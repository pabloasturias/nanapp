import type { BottleLog, BreastfeedingLog } from '../components/tools/types';

export function parseBottleAmount(value: string): number | null {
    const normalized = value.trim().replace(',', '.');
    if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
    const amount = Number(normalized);
    return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function bottleAmountMl(log: BottleLog): number {
    if (!Number.isFinite(log.amount) || log.amount <= 0) return 0;
    return log.unit === 'oz' ? log.amount * 29.5735295625 : log.unit === 'ml' ? log.amount : 0;
}

export function feedingToday(bottles: BottleLog[], breastfeeding: BreastfeedingLog[], now = Date.now()) {
    const start = new Date(now).setHours(0, 0, 0, 0);
    const today = (log: { timestamp: number }) => log.timestamp >= start && log.timestamp <= now;
    return {
        bfToday: breastfeeding.filter(today).length,
        bottleToday: Math.round(bottles.filter(log => today(log) && log.type !== 'water')
            .reduce((sum, log) => sum + bottleAmountMl(log), 0)),
    };
}

// Local calendar days, including days without records. Missing days are never invented.
export function bottleHistory(logs: BottleLog[], days = 14, now = Date.now()) {
    const first = new Date(now);
    first.setHours(0, 0, 0, 0);
    first.setDate(first.getDate() - days + 1);
    return Array.from({ length: days }, (_, index) => {
        const date = new Date(first);
        date.setDate(date.getDate() + index);
        const end = new Date(date);
        end.setDate(end.getDate() + 1);
        const records = logs.filter(log => log.type !== 'water' && log.timestamp >= date.getTime()
            && log.timestamp < end.getTime() && log.timestamp <= now);
        return { timestamp: date.getTime(), totalMl: records.reduce((sum, log) => sum + bottleAmountMl(log), 0), count: records.length };
    });
}
