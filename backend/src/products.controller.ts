import {FileInterceptor} from '@nestjs/platform-express';
import {randomUUID} from 'node:crypto';
import {StreamableFile,UseInterceptors,UploadedFile,Delete,ParseUUIDPipe,Body,Controller,Get,Post,Patch,Param,Query,UnauthorizedException,BadRequestException,NotFoundException,ConflictException,Injectable,SetMetadata,type CanActivate,type ExecutionContext} from '@nestjs/common';
import {Reflector} from '@nestjs/core';
import {JwtService} from '@nestjs/jwt';
import {Pool,type QueryResult} from 'pg';
import {compare} from 'bcryptjs';
import {describe,fields,forms,normalize} from './domain/attributes.js';
import {slugify} from './domain/slug.js';
const Public=()=>SetMetadata('public',true);
const cardColumns=`p.slug,p.title,COALESCE(p.sale_price,p.price)::float8 AS price,
 CASE WHEN p.sale_price IS NOT NULL THEN p.price::float8 END AS "oldPrice",
 p.category,c.name AS "categoryName",p.subcategory,p.gender,p.images`;
function categoryName(input:unknown){
 const name=typeof input==='string'?input.trim().replace(/\s+/g,' '):'';
 if(!name)throw new BadRequestException('Введите название категории');
 if(name.length>120)throw new BadRequestException('Название категории должно быть не длиннее 120 символов');
 return name;
}
function categoryConflict(e:unknown){
 return (e as {code?:string}).code==='23505'?new ConflictException('Категория с таким названием уже существует'):e;
}
/** Адрес создаётся из названия, занятый получает номер: `protein`, `protein-2`. `insert` не добавляет строку, если адрес занят. */
async function insertWithSlug(name:string,fallback:string,insert:(slug:string)=>Promise<QueryResult>){
 const base=slugify(name)||fallback;
 for(let n=1;;n++){
  const {rows}=await insert(n===1?base:`${base}-${n}`);
  if(rows.length)return rows[0];
 }
}
@Injectable()
export class Guard implements CanActivate {
 constructor(private reflector:Reflector,private jwt:JwtService){}
 async canActivate(ctx:ExecutionContext){
 if(this.reflector.get('public',ctx.getHandler()))return true;
 const token=ctx.switchToHttp().getRequest().headers.authorization?.split(' ');
 try{if(token?.[0]!=='Bearer')throw Error();await this.jwt.verifyAsync(token[1]);return true;}catch{throw new UnauthorizedException();}
 }
}
@Injectable()
export class ProductsRepository {
 db=new Pool();
 // Без обработчика обрыв простаивающего соединения с базой завершает весь процесс.
 constructor(){this.db.on('error',e=>console.error('Потеряно соединение с базой:',e.message));}
 async categories(){return (await this.db.query('SELECT slug,name FROM categories ORDER BY name')).rows;}
 async adminCategories(){return (await this.db.query('SELECT c.slug,c.name,count(p.slug)::int AS products FROM categories c LEFT JOIN products p ON p.category=c.slug GROUP BY c.slug ORDER BY c.name')).rows;}
 async createCategory(input:unknown){
  const name=categoryName(input);
  try{return await insertWithSlug(name,'razdel',slug=>this.db.query('INSERT INTO categories(slug,name) VALUES($1,$2) ON CONFLICT(slug) DO NOTHING RETURNING slug,name,0 AS products',[slug,name]));}
  catch(e){throw categoryConflict(e);}
 }
 async renameCategory(slug:string,input:unknown){
  const name=categoryName(input);
  try{
   const {rows}=await this.db.query('UPDATE categories SET name=$2 WHERE slug=$1 RETURNING slug,name',[slug,name]);
   if(!rows.length)throw new NotFoundException('Категория не найдена');
   return rows[0];
  }catch(e){throw categoryConflict(e);}
 }
 // Товары и их фото удаляет база по внешним ключам, поэтому всё происходит одной операцией.
 async deleteCategory(slug:string){
  const {rows}=await this.db.query('WITH doomed AS (SELECT count(*)::int AS products FROM products WHERE category=$1), gone AS (DELETE FROM categories WHERE slug=$1 RETURNING slug) SELECT products FROM doomed,gone',[slug]);
  if(!rows.length)throw new NotFoundException('Категория уже удалена');
  return {deletedProducts:rows[0].products};
 }
 async storefront(slugs?:string[]){
  return (await this.db.query(`SELECT ${cardColumns} FROM products p JOIN categories c ON c.slug=p.category WHERE p.active AND ($1::text[] IS NULL OR p.slug=ANY($1)) ORDER BY lower(p.title),p.slug`,[slugs??null])).rows;
 }
 async storefrontProduct(slug:string){
  const {rows}=await this.db.query(`SELECT ${cardColumns},p.brand,p.description,p.form,p.attributes,p.legacy_attributes FROM products p JOIN categories c ON c.slug=p.category WHERE p.active AND p.slug=$1`,[slug]);
  if(!rows.length)throw new NotFoundException('Товар не найден');
  const {form,attributes,legacy_attributes,...product}=rows[0];
  return {...product,details:describe({brand:product.brand,form,attributes,legacy_attributes})};
 }
 async adminProducts(){return (await this.db.query('SELECT slug,title,brand,price,sale_price,form,active,attributes,category,subcategory,gender,images,description FROM products ORDER BY slug')).rows;}
 async deleteProducts(slugs:unknown){
  if(!Array.isArray(slugs)||!slugs.length||slugs.length>1000||slugs.some(s=>typeof s!=='string'))throw new BadRequestException('Выберите товары для удаления');
  return {deleted:(await this.db.query('DELETE FROM products WHERE slug=ANY($1)',[slugs])).rowCount??0};
 }
 /** Без `slug` создаёт товар. У существующего адрес не меняется, чтобы не ломались ссылки и корзины покупателей. */
 async save(p:any,slug?:string):Promise<{slug:string}>{
 const create=slug===undefined;
 if(!p||typeof p.title!=='string'||!p.title.trim()||typeof p.brand!=='string'||!p.brand.trim()||(!forms.includes(p.form)&&(create||p.form!==null))||typeof p.active!=='boolean')throw new BadRequestException('Проверьте название, бренд и форму');
 for(const n of [p.price,p.sale_price])if(n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0))throw new BadRequestException('Неверная цена');
 if(p.sale_price!==null&&(p.price===null||p.sale_price>=p.price))throw new BadRequestException('Проверьте скидку');
 let attrs;try{attrs=normalize(p.attributes);}catch(e){throw new BadRequestException((e as Error).message);}
 const values=[p.title,p.brand,p.price,p.sale_price,p.form,p.active,attrs,p.description||'',p.category??null];
 try{
  if(create)return await insertWithSlug(p.title,'tovar',free=>this.db.query("INSERT INTO products(slug,title,brand,price,sale_price,form,active,attributes,description,category,gender) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,'other'),'U') ON CONFLICT(slug) DO NOTHING RETURNING slug",[free,...values]));
  const {rows}=await this.db.query('UPDATE products SET title=$2,brand=$3,price=$4,sale_price=$5,form=$6,active=$7,attributes=$8,description=$9,subcategory=CASE WHEN $10::text IS NOT NULL AND category<>$10 THEN NULL ELSE subcategory END,category=COALESCE($10,category) WHERE slug=$1 RETURNING slug',[slug,...values]);
  if(!rows.length)throw new NotFoundException('Товар не найден');
  return rows[0];
 }catch(e){if((e as any).code==='23503')throw new BadRequestException('Выберите существующую категорию');throw e;}
 }
}
@Controller('api')
export class ProductsController {
 constructor(private repo:ProductsRepository,private jwt:JwtService){}
 @Public() @Post('auth/login') async login(@Body() p:any){
 const correct=await compare(typeof p?.password==='string'?p.password:'',process.env.ADMIN_HASH!);
 if(!correct||p.login!==process.env.ADMIN_LOGIN)throw new UnauthorizedException('Неверные данные входа');
 return {token:await this.jwt.signAsync({sub:'admin'})};
 }
 @Public() @Get('products') list(@Query('slugs') slugs?:string|string[]){return this.repo.storefront(slugs===undefined?undefined:[slugs].flat().join(',').split(',').slice(0,200));}
 @Public() @Get('products/:slug') product(@Param('slug') slug:string){return this.repo.storefrontProduct(slug);}
 @Public() @Get('categories') categories(){return this.repo.categories();}
 @Post('admin/products/:slug/photos')
 @UseInterceptors(FileInterceptor('photo',{limits:{fileSize:5*1024*1024,files:1}}))
 async upload(@Param('slug') slug:string,@UploadedFile() file?:{buffer:Buffer}){
  const b=file?.buffer;
  if(!b)throw new BadRequestException('Выберите файл');
  const mime=b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':
   b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':
   b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'?'image/webp':null;
  if(!mime)throw new BadRequestException('Поддерживаются JPEG, PNG и WebP');
  const id=randomUUID(),url='/api/photos/'+id;
  const r=await this.repo.db.query('WITH changed AS (UPDATE products SET images=array_append(images,$2) WHERE slug=$1 RETURNING slug) INSERT INTO product_photos SELECT $3,slug,$4,$5 FROM changed',[slug,url,id,mime,b]);
  if(!r.rowCount)throw new NotFoundException();
  return {url};
 }
 @Public() @Get('photos/:id')
 async photo(@Param('id',ParseUUIDPipe) id:string){
  const {rows}=await this.repo.db.query('SELECT bytes,mime FROM product_photos WHERE id=$1',[id]);
  if(!rows.length)throw new NotFoundException();
  return new StreamableFile(rows[0].bytes,{type:rows[0].mime});
 }
 @Delete('admin/products/:slug/photos')
 async removePhoto(@Param('slug') slug:string,@Body() body:{url:string}){
  const r=await this.repo.db.query("WITH changed AS (UPDATE products SET images=array_remove(images,$2) WHERE slug=$1 AND $2=ANY(images) RETURNING slug), removed AS (DELETE FROM product_photos WHERE slug IN (SELECT slug FROM changed) AND '/api/photos/'||id::text=$2) SELECT slug FROM changed",[slug,body.url]);
  if(!r.rowCount)throw new NotFoundException();
  return {removed:true};
 }
 @Post('admin/categories') createCategory(@Body() p:any){return this.repo.createCategory(p?.name);}
 @Patch('admin/categories/:slug') renameCategory(@Param('slug') slug:string,@Body() p:any){return this.repo.renameCategory(slug,p?.name);}
 @Delete('admin/categories/:slug') deleteCategory(@Param('slug') slug:string){return this.repo.deleteCategory(slug);}
 @Get('admin/catalog') async catalog(){return {products:await this.repo.adminProducts(),categories:await this.repo.adminCategories(),fields,forms};}
 @Delete('admin/products') deleteProducts(@Body() p:any){return this.repo.deleteProducts(p?.slugs);}
 @Delete('admin/products/:slug') async deleteProduct(@Param('slug') slug:string){
  const result=await this.repo.deleteProducts([slug]);
  if(!result.deleted)throw new NotFoundException('Товар уже удалён');
  return result;
 }
 @Post('admin/products') create(@Body() p:any){return this.repo.save(p);}
 @Patch('admin/products/:slug') update(@Param('slug') slug:string,@Body() p:any){return this.repo.save(p,slug);}
}

