/** Keep fixed screens inside the visible viewport and rescue the active field after IME reflow. */
export interface VisibleFrame {top:number;height:number;scale:number}
export function readVisibleFrame(win:Window):VisibleFrame {
    const viewport=win.visualViewport;
    return {top:Math.max(0,viewport?.offsetTop??0),height:Math.max(1,viewport?.height??win.innerHeight),scale:viewport?.scale??1};
}
const editable=(element:Element|null):element is HTMLElement=>element instanceof HTMLElement&&element.matches('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,select,[contenteditable="true"]');
export function keepFocusedFieldVisible(doc:Document,win:Window):void {
    const field=doc.activeElement;if(!editable(field)||!field.isConnected)return;
    const frame=readVisibleFrame(win),margin=12;
    for(let parent=field.parentElement;parent&&parent!==doc.body;parent=parent.parentElement){
        if(!/(auto|scroll)/.test(win.getComputedStyle(parent).overflowY)||parent.scrollHeight<=parent.clientHeight+1)continue;
        const clip=parent.getBoundingClientRect();
        const rawTop=Math.max(frame.top+4,clip.top),rawBottom=Math.min(frame.top+frame.height-4,clip.bottom);
        const label=field.closest?.('label');
        const labelled=label&&parent.contains(label)?label.getBoundingClientRect():null;
        const box=labelled&&labelled.height<=rawBottom-rawTop?labelled:field.getBoundingClientRect();
        const gap=Math.min(margin,Math.max(0,(rawBottom-rawTop-box.height)/2));
        const top=rawTop+gap,bottom=rawBottom-gap;
        if(bottom<=top)continue;
        const delta=box.height>bottom-top?box.top-top:box.bottom>bottom?box.bottom-bottom:box.top<top?box.top-top:0;
        if(Math.abs(delta)>1)parent.scrollTop+=delta;
    }
}
export function installKeyboardViewport(doc:Document=document,win:Window=window):()=>void {
    const root=doc.documentElement,viewport=win.visualViewport;
    let baseline=win.innerHeight,raf=0,settle:number|undefined;
    const rescue=()=>{raf=0;keepFocusedFieldVisible(doc,win);};
    const update=()=>{
        const frame=readVisibleFrame(win);
        // Pinch zoom changes the visual viewport, not the intended layout size.
        if(Math.abs(frame.scale-1)<.01){
            root.style.setProperty('--app-visible-height',`${frame.height}px`);
            root.style.setProperty('--app-visible-top',`${frame.top}px`);
            if(!editable(doc.activeElement))baseline=Math.max(win.innerHeight,frame.height);
            else baseline=Math.max(baseline,win.innerHeight,frame.height);
            root.dataset.keyboardOpen=String(editable(doc.activeElement)&&baseline-frame.height>120);
        }
        if(raf)win.cancelAnimationFrame(raf);
        raf=win.requestAnimationFrame(rescue);
        if(settle)win.clearTimeout(settle);
        settle=win.setTimeout(()=>{settle=undefined;keepFocusedFieldVisible(doc,win);},120);
    };
    const reset=()=>{baseline=win.innerHeight;update();};
    viewport?.addEventListener('resize',update);viewport?.addEventListener('scroll',update);
    win.addEventListener('resize',update);win.addEventListener('orientationchange',reset);
    doc.addEventListener('focusin',update,true);doc.addEventListener('input',update,true);doc.addEventListener('focusout',update,true);
    update();
    return()=>{viewport?.removeEventListener('resize',update);viewport?.removeEventListener('scroll',update);win.removeEventListener('resize',update);win.removeEventListener('orientationchange',reset);doc.removeEventListener('focusin',update,true);doc.removeEventListener('input',update,true);doc.removeEventListener('focusout',update,true);if(raf)win.cancelAnimationFrame(raf);if(settle)win.clearTimeout(settle);root.style.removeProperty('--app-visible-height');root.style.removeProperty('--app-visible-top');delete root.dataset.keyboardOpen;};
}
