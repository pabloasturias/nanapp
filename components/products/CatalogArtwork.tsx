import React from 'react';
import { Moon,Leaf,Heart,Backpack,Bath,Blocks,BookOpen } from 'lucide-react';
const symbols:Record<string,React.ElementType>={sleep:Moon,environment:Leaf,mom:Heart,travel:Backpack,hygiene:Bath,toys:Blocks,books:BookOpen};
const colors:Record<string,string>={sleep:'#e3c79f',environment:'#a7c4b2',mom:'#dbb6b0',travel:'#b3c2db',hygiene:'#b3c9c8',toys:'#dfca9f',books:'#c5b8d4'};
export const CatalogArtwork:React.FC<{category:string;hero?:boolean}>=({category,hero=false})=>{
 const Icon=symbols[category]??BookOpen,color=colors[category]??'#dfca9f';
 return <div aria-hidden="true" className={'relative overflow-hidden flex items-center justify-center '+(hero?'h-40':'h-28')} style={{background:'linear-gradient(145deg,#273144,#192233)'}}><svg viewBox="0 0 320 180" className="absolute inset-0 w-full h-full" fill="none"><ellipse cx="160" cy="143" rx="102" ry="10" fill="#111b2b" opacity=".45"/><circle cx="160" cy="87" r="60" fill={color} opacity=".06"/><circle cx="160" cy="87" r="45" stroke={color} strokeOpacity=".16"/><path d="M45 42h9m-4-4v8M250 56h10m-5-5v10M78 117h8m-4-4v8" stroke={color} strokeOpacity=".65" strokeLinecap="round"/><circle cx="236" cy="126" r="3" fill={color} opacity=".5"/><circle cx="98" cy="34" r="2" fill={color} opacity=".4"/><path d="M39 160Q94 146 132 160T224 160T298 160" stroke={color} strokeOpacity=".13"/></svg><Icon size={hero?68:46} strokeWidth={1.1} style={{color}} className="relative"/></div>;
};
