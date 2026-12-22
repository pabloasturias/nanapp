import { escapeXml } from './keepsake';
import { wrapKeepsakeText } from './keepsakeDetails';
import { shortStoryDate,storyMonthTitle,type StoryMonth } from './babyStory';
import { heightMeasurementLabel } from './growthLabels';

export type StorySocialLayout='story'|'post';
export type StorySocialTheme='ivory'|'midnight';
export interface StorySocialOptions {
    name:string;month:StoryMonth;layout:StorySocialLayout;theme:StorySocialTheme;
    showName:boolean;showMeasurements:boolean;eventIds:readonly string[];dedication:string;photo?:string;
}
export const STORY_DEDICATIONS=[
    'Hoy no puedo detener el tiempo. Pero puedo guardar este pedacito de ti.',
    'No sé cuándo creciste tanto. Solo sé que cada día te quiero un poco más.',
    'Tu historia empezó cambiando la mía.',
] as const;
export function defaultStoryEventIds(month:StoryMonth):string[]{return month.events.filter(event=>event.kind!=='growth').slice(-3).map(event=>event.id);}
const clean=(value:string,max:number)=>Array.from(value.trim()).slice(0,max).join('');
export function storySocialSvg(options:StorySocialOptions):string {
    const story=options.layout==='story',height=story?1920:1350;
    const dark=options.theme==='midnight';
    const color={paper:dark?'#172237':'#f8f3ec',ink:dark?'#fff3df':'#30364e',muted:dark?'#d2bfa1':'#8a765a',line:dark?'#596477':'#d9cbb7',soft:dark?'#23324a':'#eee5d7',gold:dark?'#e7c792':'#b89a6a'};
    const name=options.showName?clean(options.name,90):'Nuestro pequeño mundo';
    const selected=new Set(options.eventIds);
    const events=options.month.events.filter(event=>selected.has(event.id)&&(options.showMeasurements||event.kind!=='growth')).slice(0,3);
    const dedication=clean(options.dedication,120),quote=wrapKeepsakeText(dedication,39).slice(0,4);
    const text=(x:number,y:number,value:string,size:number,extra='')=>{
        const estimate=Array.from(value).reduce((sum,char)=>sum+(/[MW@#%\u2e80-\u9fff]/u.test(char)||char.codePointAt(0)!>65535?1:/[il.,'\s]/u.test(char)?.3:.62),0)*size;
        const available=x===540?840:945-x;
        const fit=estimate>available&&!extra.includes('textLength=')?`textLength="${available}" lengthAdjust="spacingAndGlyphs"`:'';
        return `<text x="${x}" y="${y}" font-size="${size}" ${fit} ${extra}>${escapeXml(value)}</text>`;
    };
    const center=(y:number,value:string,size:number,extra='')=>text(540,y,value,size,`text-anchor="middle" ${extra}`);
    const star=(x:number,y:number,r:number)=>`<path d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z" fill="${color.gold}"/>`;
    const photo=options.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(options.photo)?options.photo:'';
    const heroY=story?675:470,heroR=story?232:166;
    const hero=photo?`<defs><clipPath id="story-portrait"><circle cx="540" cy="${heroY}" r="${heroR}"/></clipPath></defs><circle cx="540" cy="${heroY}" r="${heroR+12}" fill="none" stroke="${color.gold}"/><image href="${photo}" x="${540-heroR}" y="${heroY-heroR}" width="${heroR*2}" height="${heroR*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#story-portrait)"/>`:`<g transform="translate(540 ${heroY})"><circle r="${heroR}" fill="${color.soft}"/><circle r="${heroR+18}" fill="none" stroke="${color.line}"/><circle cx="-16" cy="-6" r="${heroR*.59}" fill="${color.gold}"/><circle cx="${heroR*.14}" cy="${-heroR*.23}" r="${heroR*.54}" fill="${color.soft}"/>${star(heroR*.62,heroR*.22,14)}${star(-heroR*.67,heroR*.45,8)}<path d="M${-heroR-60} 60Q0 ${heroR+60} ${heroR+70} -50" fill="none" stroke="${color.line}"/></g>`;
    const eventTop=story?1010:730,step=story?129:96;
    const cards=events.map((event,index)=>{const y=eventTop+index*step;const wrapped=wrapKeepsakeText(clean(event.title,100),37),limit=story?2:1;const title=wrapped.slice(0,limit);if(wrapped.length>limit)title[title.length-1]+='…';return `<g>${text(134,y,String(index+1).padStart(2,'0'),17,`fill="${color.muted}"`)}<path d="M188 ${y-8}H945" stroke="${color.line}"/>${text(204,y+27,shortStoryDate(event.timestamp),16,`fill="${color.muted}"`)}${title.map((line,i)=>text(204,y+65+i*31,line,28,'font-family="Georgia,serif"')).join('')}</g>`;}).join('');
    const measures:[string,number|undefined,string][]=[['Peso',options.month.weight,'kg'],[heightMeasurementLabel(options.month.heightMethod),options.month.height,'cm'],['Cabeza',options.month.head,'cm']];
    const recorded=options.showMeasurements?measures.filter(([,value])=>value!==undefined&&Number.isFinite(value)):[];
    const measureY=story?1440:1048;
    const stats=recorded.map(([label,value,unit],index)=>{const width=252,gap=18,start=(1080-(recorded.length*width+(recorded.length-1)*gap))/2,x=start+index*(width+gap);const labelLines=wrapKeepsakeText(label,24).slice(0,2);return `<rect x="${x}" y="${measureY}" width="${width}" height="98" rx="22" fill="${color.soft}"/>${labelLines.map((line,i)=>text(x+18,measureY+23+i*16,line,13,`fill="${color.muted}"`)).join('')}${text(x+18,measureY+78,`${value!.toLocaleString('es-ES',{maximumFractionDigits:2})} ${unit}`,27,'font-family="Georgia,serif"')}`;}).join('');
    // With three event cards and optional metrics, dedicate the lower band to one short quote.
    const quoteY=story?(recorded.length?1582:1480):(recorded.length?1190:1110);
    const quoteSize=story?31:27,quoteStep=story?38:32;
    const quoteLines=recorded.length?wrapKeepsakeText(dedication,story?44:63).slice(0,story?3:2):quote;
    const empty=!events.length?`${center(story?1060:750,'Los días pasan. El amor se queda.',34,'font-family="Georgia,serif"')}${center(story?1110:800,'Un mes de pequeños instantes, una vida para recordarlos.',19,`fill="${color.muted}"`)}`:'';
    const nameSize=Math.max(32,Math.min(story?93:82,1350/Math.max(1,Array.from(name).length)));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${height}" viewBox="0 0 1080 ${height}"><rect width="1080" height="${height}" fill="${color.paper}"/><circle cx="1060" cy="70" r="290" fill="${color.soft}" opacity=".5"/><circle cx="-70" cy="${height-90}" r="280" fill="${color.soft}" opacity=".6"/><rect x="44" y="44" width="992" height="${height-88}" rx="70" fill="none" stroke="${color.line}"/>${star(154,story?440:330,9)}${star(925,story?865:608,12)}${star(848,story?408:283,6)}<g font-family="Arial,sans-serif" fill="${color.ink}">${center(story?232:118,'UN MES DE TI',17,`letter-spacing="5" fill="${color.muted}"`)}${center(story?340:219,name,nameSize,`font-family="Georgia,serif" ${Array.from(name).length>24?'textLength="820" lengthAdjust="spacingAndGlyphs"':''}`)}${center(story?390:266,storyMonthTitle(options.month.index),24,`fill="${color.muted}"`)}${hero}${cards}${empty}${stats}${quoteLines.map((line,index)=>center(quoteY+index*quoteStep,line,quoteSize,`font-family="Georgia,serif" font-style="italic"`)).join('')}<path d="M438 ${story?1700:1260}H642" stroke="${color.line}"/>${center(story?1740:1297,'N A N A P P',18,`letter-spacing="3" fill="${color.muted}"`)}${story?center(1772,'Nanas y recuerdos para guardar vuestra historia',14,`fill="${color.muted}"`):''}</g></svg>`;
}
