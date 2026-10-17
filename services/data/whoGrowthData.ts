import { WHO_WEIGHT } from './whoWeightOfficial';
import { WHO_DIMENSIONS } from './whoDimensionsOfficial';

export const WHO_DATA = {
    boys: {weight: WHO_WEIGHT.boys, ...WHO_DIMENSIONS.boys},
    girls: {weight: WHO_WEIGHT.girls, ...WHO_DIMENSIONS.girls},
};

export function getPercentiles(gender: 'boy'|'girl'|'unknown', type: 'weight'|'length'|'head', month: number) {
    if (gender === 'unknown' || !Number.isFinite(month)) return null;
    const rows = WHO_DATA[gender === 'girl' ? 'girls' : 'boys'][type];
    if (month < rows[0][0] || month > rows[rows.length-1][0]) return null;
    const upper = rows.find(row=>row[0] >= month)!;
    const lower = rows[Math.max(0,rows.indexOf(upper)-1)];
    const ratio = upper[0] === lower[0] ? 0 : (month-lower[0])/(upper[0]-lower[0]);
    const interpolate = (column:number) => lower[column]+(upper[column]-lower[column])*ratio;
    return {p3:interpolate(1),p15:interpolate(2),p50:interpolate(3),p85:interpolate(4),p97:interpolate(5)};
}
