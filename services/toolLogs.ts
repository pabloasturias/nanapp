export interface StoredLog { id?: string; timestamp: number; babyId?: string }
export const sameRecord = (a: StoredLog, b: StoredLog) => a.id && b.id ? a.id === b.id : a.timestamp === b.timestamp && a.babyId === b.babyId;

export function parseLogs<T extends StoredLog>(saved: string | null): T[] {
    const logs = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(logs) || logs.some(log => !log || typeof log !== 'object' || Array.isArray(log)
        || !Number.isFinite(log.timestamp) || Math.abs(log.timestamp) > 8.64e15
        || (log.babyId !== undefined && typeof log.babyId !== 'string'))) {
        throw new Error('Invalid saved tool records');
    }
    return [...logs].sort((a, b) => b.timestamp - a.timestamp);
}
// undefined retains the all-records API; null explicitly selects unassigned records.
export function belongsToBaby(log: StoredLog, babyId: string | null | undefined) {
    return babyId === undefined || (babyId === null ? !log.babyId : log.babyId === babyId);
}
export function selectLogs<T extends StoredLog>(logs: T[], babyId: string | null | undefined): T[] {
    return logs.filter(log => belongsToBaby(log, babyId));
}
export function hoursSinceLastWet(logs: (StoredLog & { type: string })[], now = Date.now()): number | null {
    const lastWet = logs.filter(log => log.type === 'wet' || log.type === 'mixed')
        .reduce<number | null>((latest, log) => latest === null ? log.timestamp : Math.max(latest, log.timestamp), null);
    return lastWet === null ? null : Math.max(0, (now - lastWet) / 3600000);
}
