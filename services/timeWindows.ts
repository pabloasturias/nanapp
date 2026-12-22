import type { SleepLog } from '../components/tools/types';
export const DAY_MS=24*60*60*1000;
export function sleepMinutesInDay(logs:readonly SleepLog[],day:Date,now=Date.now()):number {
    const start=new Date(day);start.setHours(0,0,0,0);
    const end=new Date(start);end.setDate(end.getDate()+1);
    return logs.reduce((sum,log)=>{
        if(!Number.isFinite(log.timestamp)||!Number.isFinite(log.endTime)||log.endTime!<=log.timestamp)return sum;
        return sum+Math.max(0,Math.min(end.getTime(),now,log.endTime!)-Math.max(start.getTime(),log.timestamp))/60000;
    },0);
}
export function timelinePosition(timestamp:number,durationSeconds:number|undefined,reference:number):{left:number;width:number}|null {
    if(!Number.isFinite(timestamp)||!Number.isFinite(reference))return null;
    const start=reference-DAY_MS,duration=Number.isFinite(durationSeconds)&&durationSeconds!>0?durationSeconds!*1000:0;
    if(duration===0){if(timestamp<start||timestamp>reference)return null;return{left:Math.min(98.5,(timestamp-start)/DAY_MS*100),width:1.5};}
    const from=Math.max(start,timestamp),to=Math.min(reference,timestamp+duration);
    if(to<=from)return null;
    const left=(from-start)/DAY_MS*100,width=(to-from)/DAY_MS*100;
    return {left,width};
}
