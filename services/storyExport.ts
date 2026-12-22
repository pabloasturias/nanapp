import { heightMeasurementLabel } from './growthLabels';
import { escapeXml } from './keepsake';
import { wrapKeepsakeText } from './keepsakeDetails';
import { shortStoryDate,StoryMonth,storyMonthTitle } from './babyStory';

export interface StoryPage {svg:string;month:number;part:number}
export function storyPages(name:string,months:StoryMonth[]):StoryPage[] {
    const pages:StoryPage[]=[];
    for(const month of months){
        // Every line gets a place; long memories continue onto another page.
        const lines:{text:string;type:'title'|'body'|'date'|'space'}[]=[];
        for(const event of month.events){
            lines.push({text:shortStoryDate(event.timestamp),type:'date'});
            lines.push(...wrapKeepsakeText(event.title,42).map(text=>({text,type:'title' as const})));
            lines.push(...wrapKeepsakeText(event.detail,62).map(text=>({text,type:'body' as const})));
            lines.push({text:'',type:'space'});
        }
        if(!lines.length){lines.push({text:'Un mes para guardar en el corazón.',type:'title'},{text:'No hace falta recordarlo todo para querer conservar estos días.',type:'body'},{text:'Aquí encontrarán su lugar sus primeras veces y los momentos que anotes.',type:'body'});}
        const portions:typeof lines[]=[];let portion:typeof lines=[],height=0;
        for(const line of lines){const next=line.type==='space'?22:line.type==='title'?38:line.type==='date'?29:32;if(height+next>740&&portion.length){portions.push(portion);portion=[];height=0;}portion.push(line);height+=next;}
        if(portion.length)portions.push(portion);
        portions.forEach((chunk,part)=>{
            const blockHeight=chunk.reduce((sum,line)=>sum+(line.type==='space'?22:line.type==='title'?38:line.type==='date'?29:32),0);
            let y=540+Math.max(0,(710-blockHeight)*.45);
            const text=(x:number,y:number,value:string,size:number,extra='')=>{
                const estimated=Array.from(value).reduce((sum,char)=>sum+(/[MW@#%\u3000-\uffff]/u.test(char)?1:/[il.,'\s]/u.test(char)?.3:.6),0)*size;
                return `<text x="${x}" y="${y}" font-size="${size}" ${estimated>840?'textLength="840" lengthAdjust="spacingAndGlyphs"':''} ${extra}>${escapeXml(value)}</text>`;
            };
            const content=chunk.map(line=>{const body=text(112,y,line.text,line.type==='title'?30:line.type==='date'?18:23,`fill="${line.type==='date'?'#8b795f':'#34394f'}" ${line.type==='title'?'font-family="Georgia,serif"':''}`);y+=line.type==='space'?22:line.type==='title'?38:line.type==='date'?29:32;return body;}).join('');
            const measurements=[['Peso',month.weight,'kg'],[heightMeasurementLabel(month.heightMethod),month.height,'cm'],['Cabeza',month.head,'cm']];
            const recorded=measurements.filter(([,value])=>typeof value==='number'&&Number.isFinite(value));
            const stats=recorded.length?recorded.map(([label,value,unit],index)=>`<rect x="${104+(3-recorded.length)*149+index*298}" y="350" width="276" height="116" rx="22" fill="#eee7dc"/>${wrapKeepsakeText(String(label),24).slice(0,2).map((line,row)=>text(126+(3-recorded.length)*149+index*298,381+row*19,line,15,'fill="#8b795f"')).join('')}${text(126+(3-recorded.length)*149+index*298,432,typeof value==='number'?`${value.toLocaleString('es-ES',{maximumFractionDigits:2})} ${unit}`:'Sin medida',25,'font-family="Georgia,serif"')}`).join(''):`<path d="M380 408H700" stroke="#d8cbb6"/>${text(540,450,'Cada mes, una nueva página juntos.',24,'text-anchor="middle" font-family="Georgia,serif" fill="#8b795f"')}`;
            pages.push({month:month.index,part,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1440" viewBox="0 0 1080 1440"><rect width="1080" height="1440" fill="#f8f3ec"/><rect x="42" y="42" width="996" height="1356" rx="38" fill="none" stroke="#d8cbb6"/><g font-family="Arial,sans-serif" fill="#34394f">${text(540,105,'N A N A P P',19,'text-anchor="middle" letter-spacing="4" fill="#987f58"')}<circle cx="540" cy="174" r="26" fill="#c1a16c"/><circle cx="553" cy="163" r="24" fill="#f8f3ec"/>${text(540,258,name,Math.min(58,820/Math.max(Array.from(name).length,1)*1.6),'text-anchor="middle" font-family="Georgia,serif"')}${text(540,304,`${storyMonthTitle(month.index)}${part?' · Continuación':''}`,27,'text-anchor="middle" fill="#8b795f"')}${text(540,333,`${shortStoryDate(month.start)} - ${shortStoryDate(month.end-1)}`,16,'text-anchor="middle" fill="#8b795f"')}${stats}${content}<path d="M112 1303H968" stroke="#d8cbb6"/>${text(540,1343,'Lo pequeño de hoy. Lo inolvidable de siempre.',21,'text-anchor="middle" font-family="Georgia,serif" fill="#8b795f"')}${text(540,1380,`Mes ${month.index+1} · ${part+1}/${portions.length}`,15,'text-anchor="middle" fill="#8b795f"')}</g></svg>`});
        });
    }
    return pages;
}

/** Small multipage image PDF; rendered pages are encoded sequentially by the caller. */
export function storyPdf(images:{jpeg:Uint8Array;width:number;height:number}[]):Uint8Array {
    if(!images.length)throw new Error('No hay páginas para exportar.');
    const encode=(text:string)=>new TextEncoder().encode(text),chunks:Uint8Array[]=[];let size=0;
    const offsets:number[]=[0],push=(chunk:Uint8Array)=>{chunks.push(chunk);size+=chunk.length;};
    const object=(id:number,text:string,stream?:Uint8Array)=>{offsets[id]=size;push(encode(`${id} 0 obj\n${text}\n`));if(stream){push(encode('stream\n'));push(stream);push(encode('\nendstream\n'));}push(encode('endobj\n'));};
    push(encode('%PDF-1.4\n'));object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_,index)=>`${3+index*3} 0 R`).join(' ')}] >>`);
    images.forEach(({jpeg,width,height},index)=>{
        const page=3+index*3,pageHeight=432*height/width,commands=encode(`q 432 0 0 ${pageHeight} 0 0 cm /Image Do Q`);
        object(page,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 ${pageHeight}] /Resources << /XObject << /Image ${page+1} 0 R >> >> /Contents ${page+2} 0 R >>`);
        object(page+1,`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,jpeg);
        object(page+2,`<< /Length ${commands.length} >>`,commands);
    });
    const xref=size;push(encode(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
    const result=new Uint8Array(size);let position=0;for(const chunk of chunks){result.set(chunk,position);position+=chunk.length;}return result;
}
