export function localInputDate(timestamp = Date.now(), includeTime = false): string {
    const date = new Date(timestamp);
    const pad = (value:number) => String(value).padStart(2,'0');
    const day = `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
    return includeTime ? `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}` : day;
}
export function parseLocalDate(value: string): number | null {
    if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(value)) return null;
    const date = new Date(value.length === 10 ? `${value}T00:00` : value);
    if (!Number.isFinite(date.getTime()) || localInputDate(date.getTime(),value.length>10) !== value) return null;
    return date.getTime();
}
export function parseRecordDate(value: string, now = Date.now()): number | null {
    const timestamp=parseLocalDate(value);
    return timestamp===null||timestamp>now?null:timestamp;
}
