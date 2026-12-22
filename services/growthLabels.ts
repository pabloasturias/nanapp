import type { GrowthLog } from '../components/tools/types';
export function heightMeasurementLabel(method:GrowthLog['heightMethod']):string {
    return method==='standing'?'Talla de pie':method==='recumbent'?'Longitud tumbado':'Longitud/talla (método sin indicar)';
}
