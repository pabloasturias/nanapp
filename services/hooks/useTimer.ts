import { NativeStorage } from '../StorageService';
import { useState, useEffect, useRef, useCallback } from 'react';

export const useTimer = (initialDuration = 40) => {
    const [duration, setDuration] = useState(Number.isFinite(initialDuration) && initialDuration > 0 ? initialDuration : 40);
    const [remaining, setRemaining] = useState<number | null>(null);
    const [isActive, setIsActive] = useState(true);
    const [revision, setRevision] = useState(0);
    const deadline = useRef<number | null>(null);
    const seconds = useRef<number | null>(null);
    const durationRef = useRef(duration);
    const interval = useRef<ReturnType<typeof setInterval> | null>(null);
    useEffect(()=>{durationRef.current=duration;NativeStorage.setItem('dw_duration',String(duration));},[duration]);
    const clear = useCallback(()=>{if(interval.current!==null)clearInterval(interval.current);interval.current=null;},[]);
    const tick = useCallback(()=>{
        if(deadline.current===null)return;
        const value=Math.max(0,Math.ceil((deadline.current-Date.now())/1000));
        seconds.current=value>0?value:null;
        setRemaining(seconds.current);
        if(value===0){clear();deadline.current=null;}
    },[clear]);
    const stop=useCallback(()=>{tick();clear();deadline.current=null;},[tick,clear]);
    const start=useCallback((reset=false)=>{
        clear();if(!isActive)return;
        seconds.current=reset||seconds.current===null||seconds.current<=0?durationRef.current*60:seconds.current;
        deadline.current=Date.now()+seconds.current*1000;
        setRemaining(seconds.current);setRevision(value=>value+1);
        interval.current=setInterval(tick,1000);
    },[clear,isActive,tick]);
    const adjust=useCallback((delta:number)=>{
        const next=Math.max(10,Math.min(720,durationRef.current+delta));const applied=next-durationRef.current;
        durationRef.current=next;setDuration(next);
        if(deadline.current!==null)deadline.current=Math.max(Date.now()+10000,deadline.current+applied*60000);
        if(seconds.current!==null){seconds.current=Math.max(10,seconds.current+applied*60);setRemaining(seconds.current);}
        setRevision(value=>value+1);
    },[]);
    const setTimerDuration=useCallback((minutes:number)=>{
        if(!Number.isFinite(minutes)||minutes<=0)return;
        durationRef.current=minutes;setDuration(minutes);
        if(seconds.current!==null){seconds.current=minutes*60;setRemaining(seconds.current);}
        if(deadline.current!==null)deadline.current=Date.now()+minutes*60000;
        setRevision(value=>value+1);
    },[]);
    const toggleActive=useCallback((playing = false)=>{
        const enabled = !isActive;
        setIsActive(enabled);clear();deadline.current=null;
        seconds.current = enabled ? durationRef.current * 60 : null;
        setRemaining(seconds.current);
        if (enabled && playing) {
            deadline.current = Date.now() + seconds.current! * 1000;
            interval.current = setInterval(tick, 1000);
        }
        setRevision(value=>value+1);
    },[clear,isActive,tick]);
    const syncNative = useCallback((value: number | null, playing: boolean) => {
        clear();
        seconds.current = value !== null && value > 0 ? value : null;
        setRemaining(seconds.current);
        setIsActive(value !== null);
        deadline.current = playing && seconds.current !== null ? Date.now() + seconds.current * 1000 : null;
        if (deadline.current !== null) interval.current = setInterval(tick,1000);
    },[clear,tick]);
    const applyPreset=useCallback((minutes:number|null,playing:boolean)=>{
        if(minutes!==null&&(!Number.isFinite(minutes)||minutes<10||minutes>720))return;
        clear();setIsActive(minutes!==null);
        if(minutes!==null){durationRef.current=minutes;setDuration(minutes);}
        seconds.current=minutes===null?null:minutes*60;setRemaining(seconds.current);
        deadline.current=playing&&seconds.current!==null?Date.now()+seconds.current*1000:null;
        if(deadline.current!==null)interval.current=setInterval(tick,1000);
        setRevision(value=>value+1);
    },[clear,tick]);
    useEffect(()=>()=>clear(),[clear]);
    return {duration,remaining,isActive,revision,start,stop,adjust,setDuration:setTimerDuration,toggleActive,syncNative,applyPreset};
};
