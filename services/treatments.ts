export interface Treatment {
    id: string;
    name: string;
    dose: string;
    frequency?: string;
    notify: boolean;
    color: string;
}

// Old configurations remain unassigned; never copy a medication or dose to another baby.
export const treatmentKey = (babyId: string | null) => babyId ? `nanapp_treatments_${babyId}` : 'nanapp_treatments';
export function parseTreatments(saved: string | null): Treatment[] {
    const entries = saved === null ? [] : JSON.parse(saved);
    if (!Array.isArray(entries) || entries.some(entry => !entry || typeof entry.id !== 'string'
        || typeof entry.name !== 'string' || typeof entry.dose !== 'string' || typeof entry.color !== 'string'
        || typeof entry.notify !== 'boolean' || (entry.frequency !== undefined && typeof entry.frequency !== 'string'))
        || new Set(entries.map(entry => entry.id)).size !== entries.length) throw new Error('Invalid treatments');
    return entries;
}
