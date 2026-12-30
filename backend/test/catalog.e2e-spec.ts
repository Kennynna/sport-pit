import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { hashSync } from 'bcryptjs';
import pg from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));
const png = Buffer.from('89504e470d0a1a0a0000', 'hex');

describe('Каталог (e2e)', () => {
  let app: INestApplication;
  let db: pg.Client;
  let token: string;

  const api = () => request(app.getHttpServer());
  const admin = (method: 'get' | 'post' | 'patch' | 'delete', url: string) =>
    api()[method](url).set('Authorization', `Bearer ${token}`);
  const count = async (table: string) =>
    Number((await db.query(`SELECT count(*) FROM ${table}`)).rows[0].count);
  const storefront = async (query = '') =>
    (await api().get(`/api/products${query}`).expect(200)).body as any[];

  beforeEach(async () => {
    // Схема пересоздаётся, поэтому запуск на рабочей базе недопустим.
    if (!process.env.PGDATABASE?.endsWith('_test'))
      throw Error('Тестам нужна отдельная база с именем на _test');
    db = new pg.Client();
    await db.connect();
    await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    execFileSync(process.execPath, [path('../scripts/migrate.mjs')], {
      env: { ...process.env, CATALOG_FILE: path('./catalog.fixture.json') },
    });
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    token = await app.get(JwtService).signAsync({ sub: 'admin' });
  });

  afterEach(async () => {
    await app?.close();
    await db?.end();
  });

  it('закрывает админские операции без токена', async () => {
    await api().get('/api/admin/catalog').expect(401);
    await api().delete('/api/admin/products').send({ slugs: ['whey-a'] }).expect(401);
    await api().delete('/api/admin/products/whey-a').expect(401);
    await api().patch('/api/admin/categories/protein').send({ name: 'X' }).expect(401);
    await api().delete('/api/admin/categories/protein').expect(401);
    expect(await count('products')).toBe(4);
  });

  describe('вход в админку', () => {
    const login = (ip: string, password: string, url = '/api/auth/login') =>
      api().post(url).set('X-Forwarded-For', ip).send({ login: 'admin', password });

    beforeEach(() => {
      process.env.ADMIN_LOGIN = 'admin';
      process.env.ADMIN_HASH = hashSync('верный', 4);
    });

    it('после пяти неудач блокирует только этот IP', async () => {
      for (let n = 0; n < 5; n++) await login('203.0.113.5', 'нет').expect(401);
      const blocked = await login('203.0.113.5', 'верный').expect(429);
      expect(blocked.body.message).toBe(
        'Слишком много неудачных попыток входа. Попробуйте через 15 мин.',
      );
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(800);
      await login('203.0.113.6', 'верный').expect(201);
      await api().get('/api/products').set('X-Forwarded-For', '203.0.113.5').expect(200);
    });

    it('не считает удачные входы', async () => {
      for (let n = 0; n < 8; n++) await login('203.0.113.5', 'верный').expect(201);
    });

    it('не обходится подделкой адреса, соседним IPv6 и другой записью пути', async () => {
      for (let n = 0; n < 5; n++) await login(`198.51.100.${n}, 203.0.113.5`, 'нет').expect(401);
      await login('10.0.0.1, 203.0.113.5', 'верный').expect(429);
      for (const url of ['/api/auth/login/', '/API/Auth/Login', '/api/auth/%6Cogin', '//api/auth/login'])
        expect([404, 429]).toContain((await login('203.0.113.5', 'верный', url)).status);
      for (let n = 0; n < 5; n++) await login(`2001:db8:1:1::${n}`, 'нет').expect(401);
      await login('2001:db8:1:1:ffff::1', 'верный').expect(429);
      await login('2001:db8:2:1::1', 'верный').expect(201);
    });

    it('считает одновременные попытки', async () => {
      const replies = await Promise.all(Array.from({ length: 20 }, () => login('203.0.113.5', 'нет')));
      expect(replies.filter((r) => r.status === 401)).toHaveLength(5);
    });
  });

  it('повторный запуск миграций ничего не меняет', async () => {
    await admin('delete', '/api/admin/products/whey-a').expect(200);
    execFileSync(process.execPath, [path('../scripts/migrate.mjs')], {
      env: { ...process.env, CATALOG_FILE: path('./catalog.fixture.json') },
    });
    expect(await count('products')).toBe(3);
  });

  it('отдаёт витрине числа, скидку, название категории и характеристики', async () => {
    await db.query("UPDATE products SET sale_price=3000 WHERE slug='whey-a'");
    const list = await storefront();
    expect(list.map((p) => p.slug)).toEqual(['bcaa-a', 'creatine-a', 'whey-a', 'whey-b']);
    expect(list[2]).toMatchObject({ price: 3000, oldPrice: 3500, categoryName: 'Протеины' });
    expect(list[0]).toMatchObject({ price: null, oldPrice: null });
    const { body } = await api().get('/api/products/whey-a').expect(200);
    expect(body.details).toEqual([
      { label: 'Бренд', value: 'Alpha' },
      { label: 'Форма выпуска', value: 'порошок' },
      { label: 'Вес нетто', value: '900 г' },
      { label: 'Вкус', value: 'Vanilla' },
    ]);
    expect(body.legacy_attributes).toBeUndefined();
    const other = await api().get('/api/products/whey-b').expect(200);
    expect(other.body.details).toContainEqual({ label: 'Вес / объём', value: '5 lb' });
  });

  it('выбирает товары по адресам и скрывает неактивные', async () => {
    await db.query("UPDATE products SET active=false WHERE slug='whey-b'");
    expect((await storefront('?slugs=whey-a,whey-b,нет-такого')).map((p) => p.slug)).toEqual(['whey-a']);
    expect(await storefront('?slugs=')).toEqual([]);
    await api().get('/api/products/whey-b').expect(404);
  });

  it('удаляет один товар вместе с фото', async () => {
    await admin('post', '/api/admin/products/whey-a/photos').attach('photo', png, 'a.png').expect(201);
    expect(await count('product_photos')).toBe(1);
    await admin('delete', '/api/admin/products/whey-a').expect(200);
    expect(await count('product_photos')).toBe(0);
    await api().get('/api/products/whey-a').expect(404);
    await admin('delete', '/api/admin/products/whey-a').expect(404);
    expect(await count('products')).toBe(3);
  });

  it('удаляет выбранные товары и не трогает остальные', async () => {
    const { body } = await admin('delete', '/api/admin/products')
      .send({ slugs: ['whey-a', 'creatine-a', 'уже-удалён'] })
      .expect(200);
    expect(body).toEqual({ deleted: 2 });
    expect((await storefront()).map((p) => p.slug)).toEqual(['bcaa-a', 'whey-b']);
  });

  it.each([{}, { slugs: [] }, { slugs: 'whey-a' }, { slugs: [1] }])(
    'отклоняет неверный список на удаление %j',
    async (body) => {
      await admin('delete', '/api/admin/products').send(body).expect(400);
      expect(await count('products')).toBe(4);
    },
  );

  it('создаёт, переименовывает категорию и проверяет повторы', async () => {
    const created = await admin('post', '/api/admin/categories')
      .send({ name: '  Для   сна ' })
      .expect(201);
    expect(created.body).toEqual({ slug: 'dlya-sna', name: 'Для сна', products: 0 });
    await admin('post', '/api/admin/categories').send({ name: 'для СНА' }).expect(409);
    const similar = await admin('post', '/api/admin/categories').send({ name: 'Для сна!' }).expect(201);
    expect(similar.body.slug).toBe('dlya-sna-2');
    await admin('post', '/api/admin/categories').send({ name: ' ' }).expect(400);
    await admin('patch', '/api/admin/categories/dlya-sna').send({ name: 'Сон' }).expect(200);
    await admin('patch', '/api/admin/categories/dlya-sna').send({ name: 'Протеины' }).expect(409);
    await admin('patch', '/api/admin/categories/net').send({ name: 'Сон 2' }).expect(404);
    const { body } = await api().get('/api/categories').expect(200);
    expect(body).toContainEqual({ slug: 'dlya-sna', name: 'Сон' });
  });

  it('сам создаёт адрес товара из названия и потом его не меняет', async () => {
    const product = {
      title: 'Протеин Whey / 1 кг', brand: 'Alpha', description: '', category: 'protein',
      price: 3999, sale_price: 3000, form: 'порошок', active: true, attributes: {},
    };
    const create = async (change = {}) =>
      (await admin('post', '/api/admin/products').send({ ...product, ...change }).expect(201)).body;
    expect(await create()).toEqual({ slug: 'protein-whey-1-kg' });
    expect(await create({ slug: 'whey-a' })).toEqual({ slug: 'protein-whey-1-kg-2' });
    expect(await create()).toEqual({ slug: 'protein-whey-1-kg-3' });
    expect(await create({ title: '★' })).toEqual({ slug: 'tovar' });
    const same = await Promise.all([create({ title: 'Новинка' }), create({ title: 'Новинка' })]);
    expect(new Set(same.map((p) => p.slug))).toEqual(new Set(['novinka', 'novinka-2']));
    await admin('patch', '/api/admin/products/protein-whey-1-kg')
      .send({ ...product, title: 'Другое название' })
      .expect(200, { slug: 'protein-whey-1-kg' });
    const { body } = await api().get('/api/products/protein-whey-1-kg').expect(200);
    expect(body).toMatchObject({ title: 'Другое название', price: 3000, oldPrice: 3999 });
    await admin('patch', '/api/admin/products/net-takogo').send(product).expect(404);
    await admin('post', '/api/admin/products').send({ ...product, title: ' ' }).expect(400);
    await admin('post', '/api/admin/products').send({ ...product, category: 'net' }).expect(400);
    expect(await count('products')).toBe(10);
  });

  it('удаляет категорию вместе с товарами и фото одной операцией', async () => {
    await admin('post', '/api/admin/products/whey-a/photos').attach('photo', png, 'a.png').expect(201);
    const before = await admin('get', '/api/admin/catalog').expect(200);
    expect(before.body.categories.find((c: any) => c.slug === 'protein').products).toBe(2);
    const { body } = await admin('delete', '/api/admin/categories/protein').expect(200);
    expect(body).toEqual({ deletedProducts: 2 });
    expect(await count('product_photos')).toBe(0);
    expect((await storefront()).map((p) => p.slug)).toEqual(['bcaa-a', 'creatine-a']);
    const orphans = await db.query(
      'SELECT 1 FROM products p LEFT JOIN categories c ON c.slug=p.category WHERE c.slug IS NULL',
    );
    expect(orphans.rowCount).toBe(0);
    await admin('delete', '/api/admin/categories/protein').expect(404);
  });

  it('удаляет товары категории и при прямом удалении в базе', async () => {
    await db.query("DELETE FROM categories WHERE slug='protein'");
    expect(await count('products')).toBe(2);
  });
});
