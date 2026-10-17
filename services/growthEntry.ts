import { parseRecordDate } from './recordDates';
import { parseBottleAmount } from './feedingSummary';

export function parseGrowthEntry(date: string, weight: string, height: string, head: string, birthDate: number, now=Date.now()) {
    const timestamp=parseRecordDate(date,now);
    if(timestamp===null || timestamp < new Date(birthDate).setHours(0,0,0,0)) throw new Error('Elige una fecha entre el nacimiento y hoy.');
    const values=[weight,height,head].map(value=>value.trim() ? parseBottleAmount(value) : undefined);
    if(values.every(value=>value===undefined))throw new Error('Introduce al menos una medida.');
    if(values.some(value=>value===null))throw new Error('Las medidas deben ser números mayores que cero. Puedes usar coma o punto.');
    return {timestamp,weightKg:values[0] as number|undefined,heightCm:values[1] as number|undefined,headCm:values[2] as number|undefined};
}
