'use client';
import './workspace.css';
import {Pencil,Package,Plus} from 'lucide-react';
import {useEffect,useState,type FormEvent} from 'react';
type Measure={value:number|string,unit:string};
type Product={images:string[],category:string,slug:string,title:string,brand:string,description:string,price:string|number|null,sale_price:string|number|null,form:string,active:boolean,attributes:Record<string,string|Measure>};
type Field={label:string,units?:string[],integer?:boolean,zero?:boolean,suggest:string[]};
type Catalog={categories:{slug:string,name:string}[],fields:Record<string,Field>,forms:string[],products:Product[]};
const fresh:Product={images:[],category:'',slug:'',title:'',brand:'',description:'',price:null,sale_price:null,form:'порошок',active:true,attributes:{}};
function PendingPhoto({file,primary,remove}:{file:File;primary:boolean;remove:()=>void}){
 const [url,setUrl]=useState('');
 useEffect(()=>{const src=URL.createObjectURL(file);setUrl(src);return ()=>URL.revokeObjectURL(src);},[file]);
 return <figure>{url&&<img src={url} alt={file.name}/>}<figcaption>{primary?'Главное · ':''}К загрузке</figcaption><button type="button" onClick={remove}>Убрать</button></figure>;
}
function packLabel(product:Product){
 return ['flavor','weight','volume','capsules','tablets','pieces'].map(key=>{
 const v=product.attributes[key];return typeof v==='string'?v:v?String(v.value)+' '+v.unit:'';
 }).filter(Boolean).join(' · ');
}
const rubles=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2});
export default function Editor(){
 const [token,T]=useState(''),[catalog,C]=useState<Catalog>(),[p,P]=useState(fresh),[editing,E]=useState(false),[message,M]=useState(''),[busy,B]=useState(false);
 const [categoryName,setCategoryName]=useState('');
 const [opened,open]=useState(false),[search,searchFor]=useState(''),[page,setPage]=useState(0),[files,queue]=useState<File[]>([]);
 const visible=catalog?.products.filter(x=>(x.title+' '+x.brand+' '+x.slug+' '+packLabel(x)).toLowerCase().includes(search.trim().toLowerCase()))||[];
 function select(row?:Product){P(row||fresh);E(!!row);queue([]);open(true);M('');}
 const set=(v:Partial<Product>)=>P({...p,...v});
 async function request(path:string,t:string,method='GET',body?:unknown){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:body?JSON.stringify(body):undefined});
 const data=await r.json().catch(()=>{throw Error('Сервис каталога вернул некорректный ответ (HTTP '+r.status+'). Попробуйте ещё раз.');});if(!r.ok){if(r.status===401){T('');C(undefined);}throw Error(data.message||'Ошибка запроса');}return data;
 }
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;B(true);M('');
 try{if(!token){const f=new FormData(e.currentTarget);const {token:t}=await request('auth/login','','POST',Object.fromEntries(f));C(await request('admin/catalog',t));T(t);}
 else{const num=(n:Product['price'])=>n==null||n===''?null:Number(n);
 await request('admin/products'+(editing?'/'+encodeURIComponent(p.slug):''),token,editing?'PATCH':'POST',{...p,price:num(p.price),sale_price:num(p.sale_price),attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,typeof v==='string'?v:{...v,value:Number(v.value)}]))});E(true);
 for(const file of files){const body=new FormData();body.append('photo',file);
 const response=await fetch('/api/admin/products/'+encodeURIComponent(p.slug)+'/photos',{method:'POST',headers:{Authorization:'Bearer '+token},body});
 if(!response.ok)throw Error('Товар сохранён. Не удалось загрузить '+file.name);
 const {url}=await response.json();P(current=>({...current,images:[...current.images,url]}));queue(current=>current.slice(1));}
 C(await request('admin/catalog',token));open(false);M('Товар сохранён');}}
 catch(err){M((err as Error).message);}finally{B(false);}}
 if(catalog&&!opened)return <main className="container inner-page admin-work"><header><div><h1>Товары</h1><p>{catalog.products.length} позиций в каталоге</p></div><button className="button button-primary" onClick={()=>select()}><Plus size={18}/> Добавить товар</button><button onClick={()=>{T('');C(undefined);}}>Выйти</button></header>
 <section className="admin-panel"><label>Поиск по каталогу<input type="search" value={search} placeholder="Название, бренд или адрес" onChange={e=>{searchFor(e.target.value);setPage(0);}}/></label><div className="table-scroll"><table><thead><tr>{['Товар','Категория','Цена','Видимость',''].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{visible.slice(page*20,page*20+20).map(row=><tr key={row.slug}><td><div className="admin-item">{row.images[0]?<img src={row.images[0]} alt=""/>:<Package aria-hidden/>}<div><strong>{row.title}</strong><small>{[row.brand,packLabel(row)].filter(Boolean).join(' · ')}</small></div></div></td><td>{catalog.categories.find(c=>c.slug===row.category)?.name}</td><td className="admin-price">{row.price==null?'По запросу':rubles.format(Number(row.sale_price??row.price))}</td><td><span className="visibility" data-active={row.active}>{row.active?'Активен':'Скрыт'}</span></td><td><button aria-label={'Редактировать '+row.title} onClick={()=>select(row)}><Pencil size={17}/></button></td></tr>)}</tbody></table></div>{!visible.length&&<div className="no-results"><p>{search?'По этому запросу товаров нет':'Каталог пуст'}</p><button onClick={()=>search?(searchFor(''),setPage(0)):select()}>{search?'Сбросить поиск':'Добавить товар'}</button></div>}<footer><button disabled={!page} onClick={()=>setPage(page-1)}>Назад</button>{page+1} / {Math.max(1,Math.ceil(visible.length/20))}<button disabled={(page+1)*20>=visible.length} onClick={()=>setPage(page+1)}>Далее</button></footer></section><p role="status">{message}</p></main>;
 return <main className="container inner-page admin-work"><h1>{token?(editing?'Редактирование товара':'Новый товар'):'Вход'}</h1><form className="admin-panel" onSubmit={submit} >
 {!catalog?<><label>Логин <input name="login" autoComplete="username" required/></label><label>Пароль <input name="password" type="password" autoComplete="current-password" required/></label></>:<>
 <button type="button" disabled={busy} onClick={async()=>{try{C(await request('admin/catalog',token));open(false);M('');}catch(err){M((err as Error).message);}}}>К списку товаров</button>

 <fieldset className="field-grid" disabled={busy}><legend>Основные сведения</legend>
 {([['slug','Адрес'],['title','Название'],['brand','Бренд'],['description','Описание'],['price','Цена'],['sale_price','Цена со скидкой']] as const).map(([k,label])=><label key={k}>{label} <input value={p[k]??''} disabled={editing&&k==='slug'} required={['slug','title','brand'].includes(k)} type={k.includes('price')?'number':'text'} step="0.01" min="0" onChange={e=>set({[k]:e.target.value})}/></label>)}
 </fieldset><fieldset className="field-grid" disabled={busy}><legend>Категория и форма</legend><label>Категория <select required value={p.category} onChange={e=>set({category:e.target.value})}><option value="">Выберите категорию</option>{catalog.categories.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
 <details><summary>Создать категорию</summary><label>Название категории <input maxLength={120} value={categoryName} onChange={e=>setCategoryName(e.target.value)}/></label>
 <button type="button" disabled={busy||!categoryName.trim()} onClick={async()=>{
  B(true);M('');
  try{const c=await request('admin/categories',token,'POST',{name:categoryName});C({...catalog,categories:[...catalog.categories,c]});P(current=>({...current,category:c.slug}));setCategoryName('');M('Категория создана и выбрана');}
  catch(err){M((err as Error).message);}finally{B(false);}
 }}>Создать и выбрать</button></details>
 <label>Форма <select required={!editing} value={p.form||''} onChange={e=>set({form:e.target.value})}><option value="">Выберите форму</option>{catalog.forms.map(f=><option key={f}>{f}</option>)}</select></label>
 </fieldset> <fieldset disabled={busy}><legend>Фотографии</legend><div className="admin-photos">{p.images.map((url,i)=><figure key={url}><img src={url} alt={p.title}/><figcaption>{i===0?'Главное фото':'Фото '+(i+1)}</figcaption><button type="button" onClick={async()=>{B(true);try{await request('admin/products/'+encodeURIComponent(p.slug)+'/photos',token,'DELETE',{url});P(current=>({...current,images:current.images.filter(i=>i!==url)}));}catch(err){M((err as Error).message);}finally{B(false);}}}>Удалить сразу</button></figure>)}{files.map((f,i)=><PendingPhoto key={f.name+i} file={f} primary={!p.images.length&&i===0} remove={()=>queue(files.filter((_,j)=>i!==j))}/>)}</div>
 <label>Добавить фото · JPEG, PNG, WebP до 5 МБ<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{const added=Array.from(e.target.files||[]);if(added.some(f=>f.size>5242880)){M('Максимальный размер фотографии — 5 МБ');return;}queue(current=>[...current,...added]);e.target.value='';}}/></label></fieldset><fieldset className="field-grid" disabled={busy}><legend>Характеристики</legend>
  {Object.entries(catalog.fields).map(([key,f])=>{const v=p.attributes[key];const change=(val:string|Measure)=>set({attributes:{...p.attributes,[key]:val}});
 return <div key={key}><label><input type="checkbox" checked={v!==undefined} onChange={e=>{if(e.target.checked)change(f.units?{value:'',unit:f.units[0]}:'');else{const a={...p.attributes};delete a[key];set({attributes:a});}}}/> {f.label}{f.suggest.includes(p.form)?' · рекомендуется':''}</label>
 {typeof v==='string'?<input aria-label={f.label} pattern=".*\S.*" required value={v} onChange={e=>change(e.target.value)}/>:v&&<><input aria-label={f.label} type="number" step={f.integer?1:'any'} min={f.zero?0:f.integer?1:0.000001} required value={v.value} onChange={e=>change({...v,value:e.target.value})}/><select aria-label="Единица" value={v.unit} onChange={e=>change({...v,unit:e.target.value})}>{f.units?.map(u=><option key={u}>{u}</option>)}</select></>}</div>})}
 </fieldset><fieldset disabled={busy}><legend>Видимость</legend><label><input type="checkbox" checked={p.active} onChange={e=>set({active:e.target.checked})}/> Активный товар</label></fieldset>

 <button type="button" onClick={()=>{T('');C(undefined);P(fresh);E(false);open(false);}}>Выйти</button></>}
 <button disabled={busy} className="button button-primary">{busy?'Подождите…':token?'Сохранить товар':'Войти'}</button><p role="status">{message}</p></form></main>}

