import type { BabyProfile } from './babyProfiles';
import type { GrowthLog } from '../components/tools/types';
import { SoundSession,summarizeSounds } from './soundHistory';
import { WHO_WEIGHT } from './data/whoWeightOfficial';

export interface KeepsakeOptions {
    baby: BabyProfile; sessions: SoundSession[]; growth: GrowthLog[];
    start: number; end: number; dedication: string; showName: boolean; showGrowth: boolean;
    soundName: (id: string) => string;
}
export const escapeXml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[character]!));
const dateLabel = (timestamp: number) => new Date(timestamp).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const text = (x: number, y: number, value: string, size = 24, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${escapeXml(value)}</text>`;
const path = (points: number[][]) => points.map(([x, y], index) => `${index ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

export function keepsakeSvg(options: KeepsakeOptions): string {
    const { baby, start, end } = options;
    const summary = summarizeSounds(options.sessions, baby.id, start, end);
    const name = options.showName ? baby.name : 'Nuestro bebé';
    const favorite = summary.favorite ? options.soundName(summary.favorite) : 'Una nana por descubrir';
    const minutes = Math.round(summary.seconds / 60);
    const maxHour = Math.max(1, ...summary.hours);
    const nameSize = Math.max(38, Math.min(96, 840 / Math.max(1, name.length) / 1.05));
    const marks = [[855,185],[910,260],[188,170],[150,320],[890,485]].map(([x,y]) => `<path d="M${x} ${y-8}V${y+8}M${x-8} ${y}H${x+8}" stroke="#b19b77" stroke-width="2"/>`).join('');
    const hourly = summary.hours.map((minutes, index) => `<rect x="${128 + index * 34}" y="${925 - minutes / maxHour * 108}" width="20" height="${minutes / maxHour * 108}" rx="6" fill="#8e9aaf"/>`).join('');
    let growth = '';
    const measurements = options.growth.filter(log => log.babyId === baby.id && log.timestamp >= start && log.timestamp < end
        && log.timestamp >= baby.birthDate && Number.isFinite(log.weightKg) && log.weightKg! > 0).sort((a,b) => a.timestamp - b.timestamp);
    if (options.showGrowth) {
        growth += text(112, 1012, 'CADA DÍA, UN POQUITO MÁS', 19, 'letter-spacing="3" fill="#8a795e"');
        if (measurements.length) {
            const age = (timestamp: number) => (timestamp - baby.birthDate) / 86400000 / 30.4375;
            const maxAge = Math.max(3, Math.ceil(Math.max(...measurements.map(log => age(log.timestamp)))));
            const references = baby.gender === 'unknown' || baby.bornPreterm === true || maxAge > 60 ? [] : WHO_WEIGHT[baby.gender === 'girl' ? 'girls' : 'boys'].filter(row => row[0] <= maxAge);
            const minWeight = Math.max(0, Math.min(...measurements.map(log=>log.weightKg!), ...(references.length ? references.map(row=>row[1]) : [])) - 0.4);
            const maxWeight = Math.max(...measurements.map(log=>log.weightKg!), ...(references.length ? references.map(row=>row[5]) : [])) + 0.4;
            const x = (months: number) => 154 + months / maxAge * 736;
            const y = (weight: number) => 1182 - (weight - minWeight) / (maxWeight - minWeight) * 120;
            growth += `<path d="M154 1048V1182H890" stroke="#d7ccbc" stroke-width="1.5" fill="none"/>`;
            for (const [column, label] of [[1,'P3'],[3,'P50'],[5,'P97']] as const) {
                if (references.length) growth += `<path d="${path(references.map(row=>[x(row[0]), y(row[column])]))}" stroke="#cec2ad" stroke-width="2" fill="none" stroke-dasharray="5 5"/>` + text(903, y(references[references.length-1][column])+5, label, 15, 'fill="#8a795e"');
            }
            growth += `<path d="${path(measurements.map(log=>[x(age(log.timestamp)),y(log.weightKg!)]))}" stroke="#797791" stroke-width="4" fill="none"/>`;
            growth += measurements.map(log=>`<circle cx="${x(age(log.timestamp))}" cy="${y(log.weightKg!)}" r="6" fill="#797791" stroke="#f8f3ec" stroke-width="2"/>`).join('');
            growth += text(140,1041,'kg',16,'fill="#8a795e"') + text(154,1210,'0 meses',16,'fill="#8a795e"') + text(890,1210,`${maxAge} meses`,16,'text-anchor="end" fill="#8a795e"');
            growth += [minWeight, (minWeight + maxWeight) / 2, maxWeight].map(weight => text(143, y(weight)+5, weight.toFixed(1).replace('.',','),14,'text-anchor="end" fill="#8a795e"')).join('');
            growth += text(112,1240,references.length ? 'Peso por edad · curvas OMS P3, P50 y P97 · medidas registradas' : 'Peso por edad · medidas registradas · sin referencia de percentiles',16,'fill="#8a795e"');
        } else {
            growth += text(540,1112,'Aquí irá su historia de crecimiento',30,'text-anchor="middle" font-family="Georgia,serif" fill="#8a795e"');
            growth += text(540,1154,'Todavía no hay medidas de peso en este periodo.',20,'text-anchor="middle" fill="#8a795e"');
        }
    } else {
        growth = text(540,1094,'Pequeños sonidos.',38,'text-anchor="middle" font-family="Georgia,serif"') + text(540,1146,'Recuerdos para siempre.',38,'text-anchor="middle" font-family="Georgia,serif"');
    }
    const dedication = options.dedication.trim().slice(0,120);
    const wordBreak = dedication.lastIndexOf(' ',60);
    const split = dedication.length > 60 ? (wordBreak > 25 ? wordBreak : 60) : -1;
    const lines = split > 0 ? [dedication.slice(0,split),dedication.slice(split).trim()] : [dedication];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
        <rect width="1080" height="1350" fill="#f8f3ec"/>
        <rect x="42" y="42" width="996" height="1266" rx="28" stroke="#d8cdbb" fill="none"/>
        <g font-family="Arial,sans-serif" fill="#30364e">
        ${text(540,104,'N A N A P P',23,'text-anchor="middle" fill="#a18a65"')}
        <circle cx="540" cy="195" r="46" fill="#e0d3b8"/><circle cx="558" cy="179" r="42" fill="#f8f3ec"/>
        ${marks}
        ${text(540,295,'Las nanas de',35,'text-anchor="middle" font-family="Georgia,serif" fill="#8a795e"')}
        ${text(540,393,name,nameSize,`text-anchor="middle" font-family="Georgia,serif" ${name.length > 20 ? 'textLength="840" lengthAdjust="spacingAndGlyphs"' : ''}`)}
        ${text(540,444,`${dateLabel(start)} — ${dateLabel(end-1)}`,21,'text-anchor="middle" fill="#8a795e"')}
        <rect x="102" y="498" width="876" height="218" rx="32" fill="#eee7de"/>
        ${text(540,544,summary.sessions?'LA NANA MÁS ESCUCHADA':'VUESTRA HISTORIA EMPIEZA AQUÍ',19,'text-anchor="middle" letter-spacing="3" fill="#8a795e"')}
        ${text(540,614,favorite,Math.max(28,Math.min(51,1300/favorite.length)),'text-anchor="middle" font-family="Georgia,serif"')}
        ${text(540,666,summary.sessions ? `${minutes} ${minutes===1?'minuto':'minutos'} juntos · ${summary.sessions} ${summary.sessions===1?'sesión':'sesiones'}` : 'El recuerdo crecerá con vuestras próximas nanas.',22,'text-anchor="middle" fill="#73788b"')}
        ${text(112,776,'NUESTROS MOMENTOS DE NANA',19,'letter-spacing="3" fill="#8a795e"')}
        ${text(112,803,summary.sessions?'Minutos de escucha por hora del día':'Cada nana irá dejando su pequeño recuerdo.',16,'fill="#8a795e"')}
        ${summary.sessions ? text(960,803,`Máximo: ${Math.round(maxHour)} min`,16,'text-anchor="end" fill="#8a795e"') : ''}
        ${summary.sessions ? hourly+'<path d="M120 927H960" stroke="#d7ccbc"/>'+[0,6,12,18,23].map(hour=>text(138+hour*34,958,`${String(hour).padStart(2,'0')} h`,16,'text-anchor="middle" fill="#8a795e"')).join('') : text(540,875,'Lo mejor de estos días es estar juntos.',27,'text-anchor="middle" font-family="Georgia,serif" fill="#8a795e"')}
        ${growth}
        ${lines.map((line,index)=>text(540,1272+index*23,line,19,`text-anchor="middle" font-family="Georgia,serif" fill="#8a795e" ${line.length>50?'textLength="800" lengthAdjust="spacingAndGlyphs"':''}`)).join('')}
        </g></svg>`;
}
