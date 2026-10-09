import { NativeStorage } from './StorageService';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { BabyProfile, FamilyState, readFamily, removeProfile, persistFamily } from './babyProfiles';
export type { BabyProfile } from './babyProfiles';

interface BabyContextType {
    babies: BabyProfile[];
    activeBabyId: string | null;
    activeBaby: BabyProfile | null;
    addBaby: (baby: Omit<BabyProfile, 'id'>) => void;
    updateBaby: (id: string, updates: Partial<BabyProfile>) => void;
    removeBaby: (id: string) => void;
    setActiveBabyId: (id: string) => void;
}
const BabyContext = createContext<BabyContextType | undefined>(undefined);

export const BabyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // Storage is ready before mounting. Loading synchronously prevents the first persistence
    // effect (including in StrictMode) from overwriting existing profiles with an empty list.
    const [family, setFamily] = useState<FamilyState | null>(() => {
        try {
            return readFamily(NativeStorage.getItem('nanapp_babies'), NativeStorage.getItem('nanapp_active_baby'));
        } catch (error) {
            console.error('Failed to load baby profiles', error);
            return null;
        }
    });
    useEffect(() => { if (family) persistFamily(NativeStorage, family); }, [family]);

    if (!family) {
        return <div role="alert" className="p-6 text-slate-200 bg-slate-950">
            <h1 className="font-bold mb-2">No hemos podido abrir los perfiles</h1>
            <p>Los datos guardados se han conservado. Cierra y vuelve a abrir Nanapp. Si continúa, no borres los datos ni reinstales la aplicación.</p>
        </div>;
    }
    const addBaby = (data: Omit<BabyProfile, 'id'>) => {
        const baby = { ...data, id: crypto.randomUUID() };
        setFamily(prev => prev && ({ babies: [...prev.babies, baby], activeBabyId: prev.activeBabyId ?? baby.id }));
    };
    const updateBaby = (id: string, updates: Partial<BabyProfile>) => {
        setFamily(prev => prev && ({ ...prev, babies: prev.babies.map(baby =>
            baby.id === id ? { ...baby, ...updates, id: baby.id } : baby) }));
    };
    const removeBaby = (id: string) => setFamily(prev => prev && removeProfile(prev, id));
    const setActiveBabyId = (id: string) => setFamily(prev =>
        prev && prev.babies.some(baby => baby.id === id) ? { ...prev, activeBabyId: id } : prev);
    return <BabyContext.Provider value={{ ...family,
        activeBaby: family.babies.find(baby => baby.id === family.activeBabyId) ?? null,
        addBaby, updateBaby, removeBaby, setActiveBabyId,
    }}>{children}</BabyContext.Provider>;
};
export const useBaby = () => {
    const context = useContext(BabyContext);
    if (!context) throw new Error('useBaby must be used within BabyProvider');
    return context;
};
