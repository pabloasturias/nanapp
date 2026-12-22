import React, { useEffect, useRef, useState } from 'react';
import { cropRectangle } from '../services/photoCrop';
import { useOverlayBack } from '../services/hooks/useOverlayBack';

export const PhotoCropper:React.FC<{source:string;onDone:(photo:string)=>void;onClose:()=>void}>=({source,onDone,onClose})=>{
    useOverlayBack(onClose,180);
    const [x,setX]=useState(50),[y,setY]=useState(50),[zoom,setZoom]=useState(1);
    const [ready,setReady]=useState(false),[error,setError]=useState('');
    const canvas=useRef<HTMLCanvasElement>(null),photo=useRef<HTMLImageElement|null>(null);
    const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
    useEffect(()=>{let cancelled=false;const image=new Image();image.onload=()=>{if(!cancelled){photo.current=image;setReady(true);}};image.onerror=()=>{if(!cancelled)setError('No se ha podido preparar el encuadre.');};image.src=source;return()=>{cancelled=true;image.onload=null;image.onerror=null;image.src='';photo.current=null;};},[source]);
    useEffect(()=>{if(!ready||!photo.current||!canvas.current)return;const image=photo.current;const crop=cropRectangle(image.naturalWidth,image.naturalHeight,x,y,zoom);const context=canvas.current.getContext('2d');context?.drawImage(image,crop.left,crop.top,crop.side,crop.side,0,0,1200,1200);},[ready,x,y,zoom]);
    return <div role="dialog" aria-modal="true" aria-label="Encuadrar foto" className="safe-padded-screen fixed inset-0 z-[180] bg-slate-950 flex flex-col p-4">
        <h3 className="text-xl text-orange-50 mb-2">Justo como quieres recordarlo</h3><p className="text-sm text-slate-400 mb-3">Arrastra la foto o ajusta el encuadre. Solo se prepara en este dispositivo.</p>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-4"><canvas aria-label="Vista previa del encuadre" ref={canvas} width={1200} height={1200} className="w-full max-w-md mx-auto aspect-square rounded-3xl touch-none bg-slate-800" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);drag.current={x:event.clientX,y:event.clientY,left:x,top:y};}} onPointerMove={event=>{if(drag.current){const width=event.currentTarget.getBoundingClientRect().width;setX(Math.max(0,Math.min(100,drag.current.left-(event.clientX-drag.current.x)/width*100)));setY(Math.max(0,Math.min(100,drag.current.top-(event.clientY-drag.current.y)/width*100)));}}} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}/>
            {([['Ampliación',zoom,1,4,.05,setZoom],['Posición horizontal',x,0,100,1,setX],['Posición vertical',y,0,100,1,setY]] as const).map(([label,value,min,max,step,set])=><label key={label} className="block text-sm text-slate-300">{label}<input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>set(Number(event.target.value))} className="block w-full h-11 accent-orange-200"/></label>)}
            {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
        </div><div className="grid grid-cols-2 gap-3 pt-4"><button type="button" onClick={onClose} className="app-button-secondary">Cancelar</button><button type="button" disabled={!ready} onClick={()=>{if(canvas.current)onDone(canvas.current.toDataURL('image/jpeg',.92));}} className="app-button-primary">Usar este encuadre</button></div>
    </div>;
};
