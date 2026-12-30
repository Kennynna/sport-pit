export const forms = ['таблетки','капсулы','порошок','жидкость','еда'];
type Field = {label:string; units?:string[]; integer?:boolean; zero?:boolean; suggest:string[]};
export const fields: Record<string,Field> = {
 weight:{label:'Вес нетто',units:['г','кг'],suggest:['порошок','еда']},
 volume:{label:'Объём',units:['мл','л'],suggest:['жидкость']},
 pieceWeight:{label:'Вес штуки',units:['г'],suggest:['еда']},
 pieces:{label:'Штук в упаковке',units:['шт.'],integer:true,suggest:['еда']},
 tablets:{label:'Таблеток',units:['табл.'],integer:true,suggest:['таблетки']},
 capsules:{label:'Капсул',units:['капс.'],integer:true,suggest:['капсулы']},
 servings:{label:'Количество порций',units:['порц.'],integer:true,suggest:['порошок']},
 portion:{label:'Размер порции',units:['г','мл','шт.'],suggest:['порошок','еда']},
 flavor:{label:'Вкус',suggest:['порошок','еда','жидкость']},
 calories:{label:'Калории на порцию',units:['ккал'],zero:true,suggest:['еда']},
 protein:{label:'Белки на порцию',units:['г'],zero:true,suggest:['еда','порошок']},
 fat:{label:'Жиры на порцию',units:['г'],zero:true,suggest:['еда']},
 carbs:{label:'Углеводы на порцию',units:['г'],zero:true,suggest:['еда']},
 ingredients:{label:'Состав',suggest:forms}, usage:{label:'Способ применения',suggest:forms},
 restrictions:{label:'Противопоказания',suggest:forms}, shelf:{label:'Срок годности',suggest:forms},
 country:{label:'Страна производства',suggest:forms}
};
export function normalize(input:unknown) {
 if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Неверный набор характеристик');
 const result:Record<string,unknown>={};
 for(const [key,value] of Object.entries(input)){
  if(!Object.hasOwn(fields,key)) throw Error('Неизвестная характеристика');
  const field=fields[key];
  if(!field.units && typeof value==='string' && value.trim()) result[key]=value.trim();
  else if(field.units && value && typeof value.value==='number' && Number.isFinite(value.value) && value.value>=0 && (field.zero || value.value>0) && (!field.integer || Number.isSafeInteger(value.value)) && field.units.includes(value.unit)){
   result[key]={value:value.value,unit:value.unit,base:value.value*(['кг','л'].includes(value.unit)?1000:1)};
  } else throw Error('Проверьте поле «'+field.label+'»');
 }
 return result;
}
// Размеры, которые импорт прайса уже перенёс в «Вес нетто» или «Объём».
const importedSize=/^\d+(?:[.,]\d+)?\s*(kg|кг|g|г|гр|ml|мл)$/i;
const amount=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3});
type Described={brand:string;form:string|null;attributes:Record<string,string|{value:number;unit:string}>;legacy_attributes:Record<string,string>};
/** Характеристики товара для витрины: готовые подписи и значения. */
export function describe(p:Described) {
 const rows:{label:string;value:string}[]=[];
 const add=(label:string,value?:string|null)=>{if(value)rows.push({label,value});};
 add('Бренд',p.brand);
 add('Форма выпуска',p.form??p.legacy_attributes['Форма выпуска']);
 const size=p.legacy_attributes['Вес / объём'];
 if(size && !importedSize.test(size) && !p.attributes.weight && !p.attributes.volume) add('Вес / объём',size);
 for(const [key,field] of Object.entries(fields)){
  const v=p.attributes[key];
  if(v!==undefined) add(field.label,typeof v==='string'?v:amount.format(v.value)+' '+v.unit);
 }
 return rows;
}
