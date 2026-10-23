import { useEffect,useRef,useState } from 'react';
import { NativeStorage } from '../StorageService';
import { activitySeconds,emptyActivityTimer,pauseActivity,readActivityTimer,startActivity,ActivityTimer } from '../activityTimer';

export function useActivityTimer(key:string,mode:string){
    const read=()=>{try{return readActivityTimer(NativeStorage.getItem(key),mode);}catch{return emptyActivityTimer(mode);}};
    const [state,setState]=useState(read),current=useRef(state),[,tick]=useState(0);
    useEffect(()=>{const value=read();current.current=value;setState(value);},[key]);
    useEffect(()=>{if(state.startedAt===null)return;const id=setInterval(()=>tick(value=>value+1),1000);const visible=()=>tick(value=>value+1);document.addEventListener('visibilitychange',visible);return()=>{clearInterval(id);document.removeEventListener('visibilitychange',visible);};},[state.startedAt]);
    const commit=(next:ActivityTimer)=>{current.current=next;setState(next);NativeStorage.setItem(key,JSON.stringify(next));};
    return {state,seconds:activitySeconds(state),readSeconds:()=>activitySeconds(current.current),start:()=>commit(startActivity(current.current)),pause:()=>commit(pauseActivity(current.current)),reset:(nextMode=current.current.mode)=>commit(emptyActivityTimer(nextMode)),setMode:(nextMode:string)=>commit({...current.current,mode:nextMode})};
}
