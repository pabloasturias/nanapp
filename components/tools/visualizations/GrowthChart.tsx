import React, { useMemo, useState } from 'react';
import { GrowthLog } from '../types';
import { WHO_DATA, getPercentiles } from '../../../services/data/whoGrowthData';
import { chartPosition } from '../../../services/chartGeometry';
import { referenceAllowed } from '../../../services/pediatricCare';

export const GrowthChart:React.FC<{logs:GrowthLog[];birthDate:number;gender:'boy'|'girl'|'unknown';type:'weight'|'height'|'head';bornPreterm?:boolean}>=({logs,birthDate,gender,type,bornPreterm})=>{
    const [period,setPeriod]=useState('auto');
    const [selected,setSelected]=useState<number|null>(null);
    const points=useMemo(()=>logs.map(log=>({age:(log.timestamp-birthDate)/86400000/30.4375,val:type==='weight'?log.weightKg:type==='height'?log.heightCm:log.headCm,date:log.timestamp,method:log.heightMethod})).filter((point):point is {age:number;val:number;date:number;method:GrowthLog['heightMethod']}=>point.val!==undefined&&Number.isFinite(point.val)&&point.val>0&&point.age>=0&&point.date<=Date.now()).sort((a,b)=>a.date-b.date),[logs,birthDate,type]);
    const maxUserAge=Math.max(0,...points.map(point=>point.age));
    const maxAge=period==='auto'?Math.max(3,Math.ceil(maxUserAge+0.5)):period==='all'?Math.max(12,Math.ceil(maxUserAge+1)):Number(period);
    const shown=points.filter(point=>point.age<=maxAge);
    const prop=type==='height'?'length':type;
    const hasStanding=type==='height'&&shown.some(point=>point.method==='standing');
    const hasUnconfirmedMethod=type==='height'&&(!shown.length||shown.some(point=>point.method!=='recumbent')); 
    const noReference=!referenceAllowed({gender,bornPreterm})||hasUnconfirmedMethod;
    const references=noReference?[]:WHO_DATA[gender==='girl'?'girls':'boys'][prop].filter(row=>row[0]<=maxAge);
    const allValues=[...shown.map(point=>point.val),...references.flatMap(row=>[row[1],row[5]])];
    const low=Math.max(0,Math.min(...allValues,allValues.length?Infinity:0)-0.5),high=Math.max(low+1,...allValues)+0.5;
    const x=(age:number)=>35+age/maxAge*250,y=(value:number)=>160-(value-low)/(high-low)*140;
    const path=(values:number[][])=>values.map(([x,y],index)=>`${index?'L':'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
    const focused=selected===null?undefined:shown[selected];
    const reference=focused&&!noReference?getPercentiles(gender,prop,focused.age):null;
    const unit=type==='weight'?'kg':'cm';
    const pick=(event:React.PointerEvent<SVGSVGElement>)=>{
        if(!shown.length)return;
        const rect=event.currentTarget.getBoundingClientRect();
        const position=chartPosition(event.clientX,rect.left,rect.width);
        let nearest=0;shown.forEach((point,index)=>{if(Math.abs(x(point.age)-35-position)<Math.abs(x(shown[nearest].age)-35-position))nearest=index;});setSelected(nearest);
    };
    return <div className="w-full space-y-3">
        <label className="flex items-center justify-between gap-3 text-xs text-slate-400">Edad representada<select aria-label={`Periodo de la gráfica de ${type==='weight'?'peso':type==='height'?'longitud':'perímetro'}`} value={period} onChange={event=>{setPeriod(event.target.value);setSelected(null);}} className="rounded-xl p-2 bg-slate-800 text-slate-200"><option value="auto">Ajuste a sus medidas</option>{[3,6,12,24].map(months=><option key={months} value={months}>0–{months} meses</option>)}<option value="all">Toda su historia</option></select></label>
        <svg role="img" aria-label={`Evolución de ${type==='weight'?'peso':type==='height'?'longitud':'perímetro craneal'}; ${shown.length} medidas visibles`} viewBox="0 0 300 190" className="w-full h-auto" style={{touchAction:'pan-y'}} onPointerDown={pick}>
            {[0,.25,.5,.75,1].map(step=><g key={step}><line x1="35" x2="285" y1={160-step*140} y2={160-step*140} stroke="#344056" strokeDasharray="3 4"/><text x="29" y={164-step*140} textAnchor="end" fontSize="10" fill="#a2aabe">{(low+(high-low)*step).toFixed(1)}</text></g>)}
            {[0,.25,.5,.75,1].map(step=><text key={step} x={35+250*step} y="181" textAnchor="middle" fontSize="10" fill="#a2aabe">{(maxAge*step).toFixed(Number.isInteger(maxAge*step)?0:1)}m</text>)}
            {[1,3,5].map(column=><path key={column} d={path(references.map(row=>[x(row[0]),y(row[column])]))} fill="none" stroke="#8e9bad" strokeWidth="1" strokeDasharray={column===3?'':'3 4'}/>)}
            <path d={path(shown.map(point=>[x(point.age),y(point.val)]))} fill="none" stroke="#ebcc9d" strokeWidth="2.5"/>
            {shown.map((point,index)=><circle key={`${point.date}-${index}`} cx={x(point.age)} cy={y(point.val)} r={selected===index?6:4} fill={selected===index?'#fff5df':'#e0bd88'} stroke="#172033" strokeWidth="1.5"/>)}
        </svg>
        {shown.length>0?<label className="block text-xs text-slate-400">Toca la gráfica o consulta una medida<select aria-label="Consultar medida en la gráfica" value={selected??''} onChange={event=>setSelected(event.target.value===''?null:Number(event.target.value))} className="app-input mt-2"><option value="">Seleccionar medida</option>{shown.map((point,index)=><option key={index} value={index}>{new Date(point.date).toLocaleDateString('es-ES')} · {point.val} {unit}</option>)}</select></label>:<p className="text-sm text-slate-400">Todavía no hay medidas en este periodo.</p>}
        {focused&&<div role="status" className="p-3 rounded-xl bg-orange-100/5 border border-orange-100/15 text-sm text-orange-50"><p>{new Date(focused.date).toLocaleDateString('es-ES')} · {focused.age.toFixed(1)} meses</p><p className="font-medium mt-1">{focused.val} {unit}</p>{reference&&<p className="text-xs text-slate-400 mt-2">Referencias a esta edad: P3 {reference.p3.toFixed(1)} · P50 {reference.p50.toFixed(1)} · P97 {reference.p97.toFixed(1)} {unit}</p>}</div>}
        <p className="text-xs text-slate-400">{bornPreterm?'Nació antes de término: se muestran sus medidas sin compararlas automáticamente con curvas de bebés a término.':hasStanding?'Talla de pie registrada: no se compara con la tabla de longitud tumbado.':gender==='unknown'?'Sin sexo de referencia: solo se muestran las medidas registradas.':hasUnconfirmedMethod?'Longitud/talla: el método no está confirmado en todas las medidas visibles; se muestran sin referencias automáticas.':type==='height'?'Longitud tumbado · referencias OMS P3, P50 y P97 hasta 24 meses.':'Referencias OMS P3, P50 y P97 hasta 60 meses.'} Edad cronológica. {!noReference&&'Las referencias mensuales son aproximadas; no son un percentil clínico individual y no se extrapolan fuera de la tabla.'} Las curvas y medidas no diagnostican ni confirman que el crecimiento sea adecuado. Consulta su interpretación con un profesional sanitario.</p>
    </div>;
};
