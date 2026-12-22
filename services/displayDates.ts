const date=(value:number|Date)=>value instanceof Date?value:new Date(value);
export const displayDate=(value:number|Date)=>date(value).toLocaleDateString('es-ES');
export const displayDateTime=(value:number|Date)=>date(value).toLocaleString('es-ES');
export const displayTime=(value:number|Date)=>date(value).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
export function localFileDate(value:number|Date):string {
    const d=date(value);if(!Number.isFinite(d.getTime()))throw new Error('Fecha de archivo no válida.');
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
