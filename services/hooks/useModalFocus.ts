import { useEffect,type RefObject } from 'react';

const focusable='button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),audio[controls],summary,[tabindex]:not([tabindex="-1"])';
const stack:HTMLElement[]=[];
const previousInert=new Map<HTMLElement,boolean>();
let observer:MutationObserver|undefined;
function topModal(){
 let best:HTMLElement|undefined,layer=-Infinity;
 for(const dialog of document.querySelectorAll<HTMLElement>('[aria-modal="true"]')){
  if(!dialog.getClientRects().length)continue;
  let root=dialog,score=0;
  for(let parent:HTMLElement|null=dialog;parent&&parent!==document.body;parent=parent.parentElement){score=Math.max(score,Number.parseInt(getComputedStyle(parent).zIndex)||0);root=parent;}
  if(score>=layer){best=root;layer=score;}
 }
 return best??stack.at(-1);
}
function targets(root:HTMLElement){return Array.from(root.querySelectorAll<HTMLElement>(focusable)).filter(node=>node.getClientRects().length&&!node.closest('[inert]'));}
function focusFirst(root:HTMLElement){(targets(root)[0]??root).focus();}
function isolate(){
    const top=topModal();
    if(!top){for(const [node,before]of previousInert)if(node.isConnected)node.inert=before;previousInert.clear();return;}
    for(const node of Array.from(document.body.children)){
        if(!(node instanceof HTMLElement))continue;
        if(!previousInert.has(node))previousInert.set(node,node.inert);
        node.inert=!(node===top||node.contains(top));
    }
}
/** Modal roots are portals; only the top root handles focus and its siblings become inert. */
export function useModalFocus(ref:RefObject<HTMLElement|null>,active=true){
    useEffect(()=>{
        const root=ref.current;if(!active||!root)return;
        const before=document.activeElement instanceof HTMLElement?document.activeElement:null;
        if(!root.hasAttribute('tabindex'))root.tabIndex=-1;
        stack.push(root);isolate();
        if(!observer){observer=new MutationObserver(isolate);observer.observe(document.body,{childList:true});}
        if(!root.contains(document.activeElement))focusFirst(root);
        const key=(event:KeyboardEvent)=>{
            if(topModal()!==root||event.key!=='Tab')return;
            const nodes=targets(root),first=nodes[0],last=nodes.at(-1);
            if(!first){event.preventDefault();root.focus();return;}
            if(event.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){event.preventDefault();first.focus();}
        };
        const focus=(event:FocusEvent)=>{if(topModal()===root&&!root.contains(event.target as Node))focusFirst(root);};
        document.addEventListener('keydown',key,true);document.addEventListener('focusin',focus,true);
        return()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('focusin',focus,true);const index=stack.indexOf(root);if(index>=0)stack.splice(index,1);if(!stack.length){observer?.disconnect();observer=undefined;for(const [node,original]of previousInert)if(node.isConnected)node.inert=original;previousInert.clear();}else isolate();queueMicrotask(()=>{const top=stack.length?topModal():undefined;if(before?.isConnected&&(!top||top.contains(before)))before.focus();else if(top&&!top.contains(document.activeElement))focusFirst(top);});};
    },[active,ref]);
}
