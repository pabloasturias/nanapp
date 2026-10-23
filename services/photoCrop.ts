export function cropRectangle(width:number,height:number,x:number,y:number,zoom:number) {
    if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new Error('Imagen no válida.');
    const clamp=(value:number,low:number,high:number)=>Math.max(low,Math.min(high,Number.isFinite(value)?value:low));
    const side=Math.min(width,height)/clamp(zoom,1,4);
    return {left:(width-side)*clamp(x,0,100)/100,top:(height-side)*clamp(y,0,100)/100,side};
}
