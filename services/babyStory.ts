import type { BabyProfile } from './babyProfiles';
import type { FirstWordsLog,GrowthLog,MemoryLog,MilestoneLog,TeethingLog } from '../components/tools/types';
import { heightMeasurementLabel } from './growthLabels';
import { milestoneTitle } from './milestoneCatalog';
import { parseRecordDate } from './recordDates';

export interface StoryEvent { id:string;timestamp:number;kind:'memory'|'milestone'|'word'|'growth'|'tooth';title:string;detail:string }
export interface StoryMonth { index:number;start:number;end:number;events:StoryEvent[];weight?:number;height?:number;head?:number;heightMethod?:GrowthLog['heightMethod'] }
export interface StorySources {growth:GrowthLog[];milestones:MilestoneLog[];words:FirstWordsLog[];memories:MemoryLog[];teeth:TeethingLog[]}
export const storyMonthTitle=(index:number)=>index===0?'Su primer mes':`Su mes ${index+1}`;
export const shortStoryDate=(timestamp:number)=>new Date(timestamp).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});
const decimal=(value:number)=>value.toLocaleString('es-ES',{maximumFractionDigits:2});

/** Anchor every anniversary to the birth day, including the 29th/30th/31st. */
export function monthAnniversary(birthDate:number,index:number):number {
    const birth=new Date(birthDate);
    const target=new Date(birth.getFullYear(),birth.getMonth()+index,1);
    const days=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();
    target.setDate(Math.min(birth.getDate(),days));target.setHours(0,0,0,0);return target.getTime();
}
export function ageMonth(birthDate:number,timestamp:number):number {
    const birth=new Date(birthDate),date=new Date(timestamp);
    let index=(date.getFullYear()-birth.getFullYear())*12+date.getMonth()-birth.getMonth();
    if(timestamp<monthAnniversary(birthDate,index))index--;
    return Math.max(0,index);
}
export function memoryDate(value:string,birthDate:number,now=Date.now(),previous?:number):number {
    const parsed=parseRecordDate(value,now);
    if(parsed===null||parsed<birthDate)throw new Error('Elige una fecha entre su nacimiento y hoy.');
    if(previous!==undefined&&previous>=birthDate&&previous<=now){const date=new Date(previous),candidate=new Date(parsed);if(date.toDateString()===candidate.toDateString())return previous;}
    return parsed;
}
export function buildBabyStory(baby:BabyProfile,sources:StorySources,now=Date.now()):StoryMonth[] {
    if(!Number.isFinite(baby.birthDate)||baby.birthDate>now)return [];
    const owns=(log:{babyId?:string;timestamp:number})=>log.babyId===baby.id&&Number.isFinite(log.timestamp)&&log.timestamp>=baby.birthDate&&log.timestamp<=now;
    const events:StoryEvent[]=[];
    const add=(kind:StoryEvent['kind'],log:{id?:string;timestamp:number},title:string,detail:string)=>events.push({kind,id:`${kind}:${log.id??log.timestamp}`,timestamp:log.timestamp,title,detail});
    for(const log of sources.memories.filter(owns))add('memory',log,log.title,log.content);
    for(const log of sources.milestones.filter(owns))add('milestone',log,milestoneTitle(log),log.title||!log.milestoneId.startsWith('custom:')?log.note??'':'');
    for(const log of sources.words.filter(owns))add('word',log,`Dijo «${log.word}»`,[log.pronunciation?`Así lo decía: «${log.pronunciation}».`:'',log.notes].filter(Boolean).join(' '));
    for(const log of sources.growth.filter(owns)){
        const detail=[log.weightKg?`${decimal(log.weightKg)} kg`:'',log.heightCm?`${decimal(log.heightCm)} cm · ${heightMeasurementLabel(log.heightMethod).toLocaleLowerCase('es-ES')}`:'',log.headCm?`${decimal(log.headCm)} cm de perímetro craneal`:''].filter(Boolean).join(' · ');
        if(detail)add('growth',log,'Un poquito más grande',detail);
    }
    for(const log of sources.teeth.filter(owns))add('tooth',log,'Un diente nuevo',log.symptoms||'Un pequeño cambio en su sonrisa.');
    const current=ageMonth(baby.birthDate,now),indexes=new Set([0,current,...events.map(event=>ageMonth(baby.birthDate,event.timestamp))]);
    return [...indexes].sort((a,b)=>a-b).map(index=>{
        const start=monthAnniversary(baby.birthDate,index),end=Math.min(monthAnniversary(baby.birthDate,index+1),now+1);
        const measurements=sources.growth.filter(log=>owns(log)&&log.timestamp>=start&&log.timestamp<end).sort((a,b)=>a.timestamp-b.timestamp);
        const last=(key:'weightKg'|'heightCm'|'headCm')=>measurements.filter(log=>Number.isFinite(log[key])&&log[key]!>0).at(-1)?.[key];
        return {index,start,end,events:events.filter(event=>event.timestamp>=start&&event.timestamp<end).sort((a,b)=>a.timestamp-b.timestamp||a.id.localeCompare(b.id)),weight:last('weightKg'),height:last('heightCm'),head:last('headCm'),heightMethod:measurements.filter(log=>Number.isFinite(log.heightCm)&&log.heightCm!>0).at(-1)?.heightMethod};
    });
}
