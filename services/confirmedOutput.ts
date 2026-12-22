export interface OutputLevel {volume:number;muted:boolean}
/** Serializes native commands and only publishes an acknowledged level. New waiting intents coalesce. */
export function createConfirmedOutput(initial:OutputLevel,send:(level:OutputLevel)=>Promise<unknown>|unknown,onConfirmed:(level:OutputLevel)=>void,onPending:(pending:boolean)=>void,onError:(message:string)=>void){
    let confirmed={...initial},desired={...initial},revision=0,running=false,work:Promise<void>=Promise.resolve();
    const request=(next:OutputLevel):Promise<void>=>{
        desired={volume:Math.max(0,Math.min(1,Number.isFinite(next.volume)?next.volume:0)),muted:next.muted};revision++;onError('');onPending(true);
        if(running)return work;
        running=true;
        work=(async()=>{
            let processed=0;
            while(processed!==revision){
                const mine=revision,level={...desired};processed=mine;
                try{await send(level);confirmed=level;onConfirmed({...level});}
                catch{if(mine===revision){desired={...confirmed};onError('No se pudo confirmar el volumen en Android. Comprueba el sonido y vuelve a intentarlo.');}}
            }
            running=false;onPending(false);
        })();
        return work;
    };
    return {request,desired:()=>({...desired}),confirmed:()=>({...confirmed}),pending:()=>running,sync(level:OutputLevel){if(!running){confirmed={...level};desired={...level};onConfirmed({...level});}}};
}
