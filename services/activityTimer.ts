export interface ActivityTimer {mode:string;firstAt:number|null;startedAt:number|null;elapsed:number}
export const emptyActivityTimer=(mode:string):ActivityTimer=>({mode,firstAt:null,startedAt:null,elapsed:0});
export function readActivityTimer(saved:string|null,mode:string):ActivityTimer {
    if(saved===null)return emptyActivityTimer(mode);
    const value=JSON.parse(saved);
    if(!value||typeof value.mode!=='string'||!Number.isFinite(value.elapsed)||value.elapsed<0||!['firstAt','startedAt'].every(key=>value[key]===null||Number.isFinite(value[key])&&value[key]>=0)||value.startedAt!==null&&value.firstAt===null)throw new Error('Cronómetro no válido');
    return value;
}
function elapsed(timer:ActivityTimer,now:number):number {return timer.elapsed+(timer.startedAt===null?0:Math.max(0,now-timer.startedAt)/1000);}
export function activitySeconds(timer:ActivityTimer,now=Date.now()):number {return Math.floor(elapsed(timer,now));}
export function startActivity(timer:ActivityTimer,now=Date.now()):ActivityTimer {return timer.startedAt!==null?timer:{...timer,firstAt:timer.firstAt??now,startedAt:now};}
export function pauseActivity(timer:ActivityTimer,now=Date.now()):ActivityTimer {return {...timer,elapsed:elapsed(timer,now),startedAt:null};}
