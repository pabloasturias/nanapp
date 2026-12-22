export interface BabyProfile {
    id: string;
    name: string;
    birthDate: number;
    gender: 'boy' | 'girl' | 'unknown';
    bornPreterm?: boolean;
    gestationalWeeks?: number;
    themeColor?: string;
    caregiverName?: string;
    caregiverRole?: 'mama' | 'papa' | 'otro';
}
export interface FamilyState { babies: BabyProfile[]; activeBabyId: string | null }

export function readFamily(savedBabies: string | null, savedActiveId: string | null): FamilyState {
    const babies = savedBabies === null ? [] : JSON.parse(savedBabies);
    if (!Array.isArray(babies) || babies.some(baby =>
        !baby || typeof baby.id !== 'string' || !baby.id || typeof baby.name !== 'string' ||
        !Number.isFinite(baby.birthDate) || !['boy', 'girl', 'unknown'].includes(baby.gender)
        || (baby.bornPreterm !== undefined && typeof baby.bornPreterm !== 'boolean')
        || (baby.gestationalWeeks !== undefined && (!Number.isInteger(baby.gestationalWeeks) || baby.gestationalWeeks < 20 || baby.gestationalWeeks > 36 || baby.bornPreterm !== true))
    ) || new Set(babies.map(baby => baby.id)).size !== babies.length) {
        throw new Error('Invalid saved baby profiles');
    }
    return {
        babies,
        activeBabyId: babies.some(baby => baby.id === savedActiveId) ? savedActiveId : babies[0]?.id ?? null,
    };
}

export function removeProfile(family: FamilyState, id: string): FamilyState {
    const babies = family.babies.filter(baby => baby.id !== id);
    return { babies, activeBabyId: babies.some(baby => baby.id === family.activeBabyId)
        ? family.activeBabyId : babies[0]?.id ?? null };
}

export function persistFamily(storage: {
    setItem(key: string, value: string): unknown;
    removeItem(key: string): unknown;
}, family: FamilyState) {
    storage.setItem('nanapp_babies', JSON.stringify(family.babies));
    if (family.activeBabyId) storage.setItem('nanapp_active_baby', family.activeBabyId);
    else storage.removeItem('nanapp_active_baby');
}

export async function persistFamilyDurably(storage: {
    setItem(key:string,value:string):unknown;
    removeItem(key:string):unknown;
    flush():Promise<void>;
}, next:FamilyState, previous:FamilyState):Promise<void> {
    readFamily(JSON.stringify(next.babies),next.activeBabyId);
    try {
        persistFamily(storage,next);
        await storage.flush();
    } catch {
        // Keep the current family selected until the whole change is confirmed.
        // A failed retry must not append a second copy of a new profile.
        try {persistFamily(storage,previous);await storage.flush();}
        catch {throw new Error('No se pudo confirmar la recuperación del perfil. Cierra y vuelve a abrir Nanapp antes de seguir; no borres los datos.');}
        throw new Error('No se ha podido confirmar el cambio del perfil. Se conserva la información anterior; vuelve a intentarlo.');
    }
}
