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
