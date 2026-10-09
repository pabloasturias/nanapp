export interface StoredLog { timestamp: number; babyId?: string }

export function parseLogs<T extends StoredLog>(saved: string | null): T[] {
    const logs = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(logs) || logs.some(log => !log || !Number.isFinite(log.timestamp))) {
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
