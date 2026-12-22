export interface CatalogViewState {
 page:'products'|'toys'|'books'|'registry'|null;category:string;query:string;onlySaved:boolean;limit:number;sort:'selection'|'name';
}
const initialCatalog:CatalogViewState={page:null,category:'all',query:'',onlySaved:false,limit:12,sort:'selection'};
/** Temporary navigation comfort; never written to backups, preferences or servers. */
export function createViewMemory(){
 let catalog:CatalogViewState={...initialCatalog};const scroll=new Map<string,number>();
 return {
  readCatalog:():CatalogViewState=>({...catalog}),saveCatalog:(value:CatalogViewState)=>{catalog={...value};},
  readScroll:(key:string)=>scroll.get(key)??0,
  saveScroll:(key:string,value:number)=>{if(!Number.isFinite(value)||value<0)return;scroll.delete(key);scroll.set(key,value);if(scroll.size>100)scroll.delete(scroll.keys().next().value!);}
 };
}
export const viewMemory=createViewMemory();
