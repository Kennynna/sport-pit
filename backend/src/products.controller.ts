import {FileInterceptor} from '@nestjs/platform-express';
import {randomUUID} from 'node:crypto';
import {StreamableFile,UseInterceptors,UploadedFile,Delete,ParseUUIDPipe,Body,Controller,Get,Post,Patch,Param,UnauthorizedException,BadRequestException,NotFoundException,ConflictException,Injectable,SetMetadata,type CanActivate,type ExecutionContext} from '@nestjs/common';
import {Reflector} from '@nestjs/core';
import {JwtService} from '@nestjs/jwt';
import {Pool} from 'pg';
import {compare} from 'bcryptjs';
import {fields,forms,normalize} from './domain/attributes.js';
const Public=()=>SetMetadata('public',true);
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
 async categories(){return (await this.db.query('SELECT slug,name FROM categories ORDER BY name')).rows;}
 async createCategory(input:unknown){
  if(typeof input!=='string')throw new BadRequestException('Введите название категории');
  const name=input.trim().replace(/\s+/g,' ');
  const slug=name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
  if(!slug || name.length>120)throw new BadRequestException('Введите название до 120 символов с буквами или цифрами');
  try{return (await this.db.query('INSERT INTO categories(slug,name) VALUES($1,$2) RETURNING slug,name',[slug,name])).rows[0];}
  catch(e){if((e as any).code==='23505')throw new ConflictException('Такая категория уже существует');throw e;}
 }
 async list(admin:boolean){return (await this.db.query('SELECT slug,title,brand,price,sale_price,form,active,attributes,category,subcategory,gender,images,description FROM products '+(admin?'':'WHERE active')+' ORDER BY slug')).rows;}
 async save(slug:string,p:any,create:boolean){
 if(!p||typeof p.title!=='string'||!p.title.trim()||typeof p.brand!=='string'||!p.brand.trim()||(!forms.includes(p.form)&&(create||p.form!==null))||typeof p.active!=='boolean'||!/^[-\p{L}\d]+$/u.test(slug))throw new BadRequestException('Проверьте название, адрес, бренд и форму');
 for(const n of [p.price,p.sale_price])if(n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0))throw new BadRequestException('Неверная цена');
 if(p.sale_price!==null&&(p.price===null||p.sale_price>=p.price))throw new BadRequestException('Проверьте скидку');
 let attrs;try{attrs=normalize(p.attributes);}catch(e){throw new BadRequestException((e as Error).message);}
 const args=[slug,p.title,p.brand,p.price,p.sale_price,p.form,p.active,attrs,p.description||'',p.category??null];
 try{const r=await this.db.query(create?"INSERT INTO products(slug,title,brand,price,sale_price,form,active,attributes,description,category,gender) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,'other'),'U')":"UPDATE products SET title=$2,brand=$3,price=$4,sale_price=$5,form=$6,active=$7,attributes=$8,description=$9,subcategory=CASE WHEN $10::text IS NOT NULL AND category<>$10 THEN NULL ELSE subcategory END,category=COALESCE($10,category) WHERE slug=$1",args);
 if(!r.rowCount)throw new NotFoundException();}catch(e){if((e as any).code==='23503')throw new BadRequestException('Выберите существующую категорию');if((e as any).code==='23505')throw new ConflictException('Адрес уже занят');throw e;}
 return {slug};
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
 @Public() @Get('products') list(){return this.repo.list(false);}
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
 @Get('admin/catalog') async catalog(){return {products:await this.repo.list(true),categories:await this.repo.categories(),fields,forms};}
 @Post('admin/products') create(@Body() p:any){return this.repo.save(p.slug,p,true);}
 @Patch('admin/products/:slug') update(@Param('slug') slug:string,@Body() p:any){return this.repo.save(slug,p,false);}
}

