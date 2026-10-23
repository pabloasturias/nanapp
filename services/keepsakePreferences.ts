export const DEFAULT_KEEPSAKE_STYLE={design:'postcard' as 'postcard'|'complete',layout:'post' as 'post'|'story',showName:true,showGrowth:true,showZodiac:true,showBirthDate:false,showListening:true};
export function readKeepsakeStyle(saved:string|null):typeof DEFAULT_KEEPSAKE_STYLE {
    try{const value=JSON.parse(saved??'null');if(!value)return {...DEFAULT_KEEPSAKE_STYLE};return {design:value.design==='complete'?'complete':'postcard',layout:value.layout==='story'?'story':'post',...Object.fromEntries(['showName','showGrowth','showZodiac','showBirthDate','showListening'].map(key=>[key,typeof value[key]==='boolean'?value[key]:DEFAULT_KEEPSAKE_STYLE[key as keyof typeof DEFAULT_KEEPSAKE_STYLE]]))} as typeof DEFAULT_KEEPSAKE_STYLE;}catch{return {...DEFAULT_KEEPSAKE_STYLE};}
}
