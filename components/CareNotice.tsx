import React from 'react';
import type { CareMessage } from '../services/pediatricCare';
import { CareGuide } from './guides/CareGuide';
import { CARE_GUIDES } from '../services/careGuides';
export const CareNotice:React.FC<{message:CareMessage|null}>=({message})=>message?<aside className="p-4 rounded-2xl border border-orange-100/20 bg-orange-100/5 text-sm text-slate-300 leading-relaxed"><h4 className="text-orange-50 font-medium mb-2">{message.title}</h4><p>{message.text}</p>{message.source&&<a href={message.source.url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-orange-100 underline mt-2 py-2">{message.source.title}</a>}</aside>:null;
export const GuideTip:React.FC<{id:string;title:string}>=({id,title})=>CARE_GUIDES[id]?<details className="rounded-2xl border border-white/10 bg-slate-900"><summary className="cursor-pointer p-4 text-sm text-orange-100">{title}</summary><CareGuide id={id} onClose={()=>{}} embedded/></details>:null;
