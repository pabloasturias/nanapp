import {useLayoutEffect,useRef} from 'react';
import {viewMemory} from '../viewMemory';
export function useRememberedScroll<T extends HTMLElement>(key:string,ready=true){
 const container=useRef<T>(null);
 useLayoutEffect(()=>{
  if(!ready||!container.current)return;
  const scroller=container.current.closest('main')??container.current,position=viewMemory.readScroll(key);
  const restore=()=>{scroller.scrollTop=position;};restore();const frame=requestAnimationFrame(restore);
  const save=()=>viewMemory.saveScroll(key,scroller.scrollTop);scroller.addEventListener('scroll',save,{passive:true});
  return()=>{cancelAnimationFrame(frame);scroller.removeEventListener('scroll',save);};
  // Cleanup must not read a list that React has already removed and clamped to zero.
 },[key,ready]);
 return container;
}
