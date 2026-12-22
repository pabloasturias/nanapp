import type { Product } from '../types';
export const PRODUCT_FAVORITES_KEY='nanapp_product_favorites';
export const AFFILIATE_DISCLOSURE='En calidad de Afiliado de Amazon, Nanapp obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables.';
export const PRODUCT_CATEGORIES:Record<string,string>={all:'Todo',sleep:'Descanso',environment:'En casa',mom:'Para ti',travel:'De paseo',hygiene:'Cuidados',toys:'Jugar juntos',books:'Lecturas'};
export function readProductFavorites(saved:string|null):number[]{
 const ids=saved===null?[]:JSON.parse(saved);
 if(!Array.isArray(ids)||ids.some(id=>!Number.isSafeInteger(id)||id<0)||new Set(ids).size!==ids.length)throw new Error('No se han podido leer los productos guardados. Tus datos se conservan.');
 return ids;
}
export function productLink(product:Pick<Product,'affiliateLink'|'url'>):{href:string;label:string}|null {
 try{const href=product.affiliateLink||product.url||'',url=new URL(href);if(url.protocol!=='https:'||!['amazon.es','www.amazon.es'].includes(url.hostname)||url.username||url.password)return null;return {href,label:'Ver producto'};}catch{return null;}
}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es-ES');
const FEATURED=[17,18,227,229,104,218,1204,204];
export type CatalogSection='products'|'toys'|'books';
export const CATALOG_SECTIONS:Record<CatalogSection,{title:string;description:string}>={
 products:{title:'Productos',description:'Para casa, cuidados y paseos.'},
 toys:{title:'Juguetes',description:'Para explorar, descubrir y jugar juntos.'},
 books:{title:'Biblioteca',description:'Lecturas para acompañarte en la crianza.'}
};
export function inCatalogSection(product:Product,section:CatalogSection):boolean {
 return section==='products'?!['toys','books'].includes(product.category):product.category===section;
}
export function filterProducts(products:Product[],options:{query:string;category:string;onlySaved:boolean;saved:readonly number[];section?:CatalogSection}):Product[]{
 const words=normalize(options.query).trim().split(/\s+/).filter(Boolean);
 return products.filter(product=>(!options.section||inCatalogSection(product,options.section))&&(options.category==='all'||product.category===options.category)&&(!options.onlySaved||options.saved.includes(product.id))&&words.every(word=>normalize([product.name,product.shortDesc,PRODUCT_CATEGORIES[product.category]??product.category].join(' ')).includes(word))).sort((a,b)=>{
  const rank=(id:number)=>{const index=FEATURED.indexOf(id);return index<0?FEATURED.length:index;};return rank(a.id)-rank(b.id)||a.id-b.id;
 });
}
export function productIntent(product:Product):string {
 const name=normalize(product.name);
 if(/sacaleches|freestyle|elvie|haakaa/.test(name))return 'Compara opciones de extracción para el uso que necesitas.';
 if(/cojin.*lactancia/.test(name))return 'Un apoyo para tus tomas; no es una superficie de sueño.';
 if(/puzzle|encaj|clasificador/.test(name))return 'Una idea para explorar formas y encajar juntos.';
 if(/bloques|apil|arcoiris/.test(name))return 'Para construir, apilar y volver a empezar jugando juntos.';
 if(/libro|cuento/.test(name)||product.category==='books')return 'Una lectura para compartir o acompañar la crianza.';
 if(/cambiador|panalera|organizador/.test(name))return 'Para tener a mano lo que usáis cada día.';
 if(/bano|banera/.test(name))return 'Para comparar opciones para el momento del baño.';
 if(/cuna|saco|pijama|sabana/.test(name))return 'Compara medidas, ajuste y las instrucciones de uso.';
 if(/luz|lampara/.test(name))return 'Una opción de iluminación para los ratitos en casa.';
 if(product.category==='toys')return 'Una idea de juego compartido; comprueba la edad del fabricante.';
 if(product.category==='travel')return 'Para comparar qué encaja con vuestros paseos y desplazamientos.';
 if(product.category==='mom')return 'Una idea para el día a día de quien también necesita cuidados.';
 if(product.category==='hygiene')return 'Compara formato, uso e ingredientes según vuestras necesidades.';
 return 'Una idea para comparar con calma, según lo que necesitáis.';
}
export function productChecklist(category:string):string[]{
 const checklist:Record<string,string[]>={
  sleep:['Medidas y compatibilidad con el espacio de descanso.','Ajuste, montaje y límites de uso del modelo.','Sueño boca arriba, superficie firme y sin objetos blandos. Ningún accesorio garantiza seguridad.'],
  environment:['Espacio disponible, montaje y estabilidad.','Acceso a cables, pilas y piezas pequeñas.','Un vigilabebés o accesorio no sustituye supervisión ni garantiza detectar una emergencia.'],
  mom:['El uso que necesitas y la comodidad para ti.','Tallas, ajustes y forma de limpieza.','Los accesorios no sustituyen una valoración si hay dolor o síntomas. Los cojines de lactancia no son para dormir al bebé.'],
  travel:['Compatibilidad, dimensiones y límites de peso o talla.','Instrucciones de ajuste, montaje y transporte.','Consulta la adecuación del modelo a tu bebé; las sillas de coche y portabebés no son su espacio habitual de sueño.'],
  hygiene:['El uso y las indicaciones concretas del fabricante.','Materiales, ingredientes y facilidad de limpieza.','En el baño, supervisión continua y al alcance de la mano. Ante síntomas, consulta sin tratarlos por una recomendación del catálogo.'],
  toys:['Edad indicada por el fabricante, piezas y advertencias.','Tamaño, materiales y estado de las piezas.','Juego acompañado; los juguetes y objetos blandos quedan fuera del espacio de sueño. No garantizan adelantar hitos.'],
  books:['El tema que te interesa y el enfoque del autor.','Formato, edición e idioma del ejemplar.','Una lectura de crianza no sustituye consejo sanitario individual.']
 };return checklist[category]??['Comprueba las instrucciones y límites de uso del modelo.'];
}
