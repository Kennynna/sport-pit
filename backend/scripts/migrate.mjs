import pg from 'pg';
import fs from 'node:fs/promises';
const db=new pg.Client();
await db.connect();
try {
 await db.query('BEGIN');
 await db.query('SELECT pg_advisory_xact_lock(270401)');
 await db.query('CREATE TABLE IF NOT EXISTS schema_migrations(version text PRIMARY KEY)');
 if(!(await db.query("SELECT 1 FROM schema_migrations WHERE version='001'")).rowCount){
 await db.query(await fs.readFile(new URL('../migrations/001_catalog.sql',import.meta.url),'utf8'));
 const rows=JSON.parse(await fs.readFile(process.env.CATALOG_FILE,'utf8'));
 for(const p of rows){
 const a=p.attributes, attrs={};
 if(a.Вкус) attrs.flavor=a.Вкус;
 const form=a['Форма выпуска']||'';
 const known=/caps|softgel|капсул/i.test(form)?'капсулы':/tab|таблет/i.test(form)?'таблетки':/powder|порошок/i.test(form)?'порошок':null;
 const size=/^(\d+(?:[.,]\d+)?)\s*(kg|кг|g|г|гр|ml|мл)$/i.exec(a['Вес / объём']||'');
 if(size){const value=Number(size[1].replace(',','.')),unit=/kg|кг/i.test(size[2])?'кг':/ml|мл/i.test(size[2])?'мл':'г';
 attrs[unit==='мл'?'volume':'weight']={value,unit,base:value*(unit==='кг'?1000:1)};}
 await db.query('INSERT INTO products(slug,title,brand,category,subcategory,gender,price,images,description,form,attributes,legacy_attributes) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[p.slug,p.title,a.Бренд||'',p.category,p.subcategory,p.gender,p.price,p.images,p.description||'',known,attrs,a]);
 }
 await db.query("INSERT INTO schema_migrations VALUES('001')");
 }
 if(!(await db.query("SELECT 1 FROM schema_migrations WHERE version='002'")).rowCount){
  await db.query(await fs.readFile(new URL('../migrations/002_categories.sql',import.meta.url),'utf8'));
  await db.query("INSERT INTO schema_migrations VALUES('002')");
 }
 if(!(await db.query("SELECT 1 FROM schema_migrations WHERE version='003'")).rowCount){
 await db.query(await fs.readFile(new URL('../migrations/003_photos.sql',import.meta.url),'utf8'));
 await db.query("INSERT INTO schema_migrations VALUES('003')");
 }
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e;} finally{await db.end();}
