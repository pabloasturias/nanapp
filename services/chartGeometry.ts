export function chartPosition(clientX:number,left:number,renderedWidth:number,logicalWidth=300,padding=35):number {
    return renderedWidth>0?(clientX-left)*logicalWidth/renderedWidth-padding:0;
}
