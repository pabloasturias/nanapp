import { NativeStorage } from './StorageService';
import React,{ createContext,useContext,useState,useRef } from 'react';
import { BabyProfile,FamilyState,readFamily,removeProfile,persistFamilyDurably } from './babyProfiles';
export type { BabyProfile } from './babyProfiles';

interface BabyContextType {
    babies: BabyProfile[];
    activeBabyId: string | null;
    isChangingBaby: boolean;
    activeBaby: BabyProfile | null;
    addBaby: (baby: Omit<BabyProfile, 'id'>) => Promise<void>;
    updateBaby: (id: string, updates: Partial<BabyProfile>) => Promise<void>;
    removeBaby: (id: string) => void;
    setActiveBabyId: (id: string) => void;
}
const BabyContext = createContext<BabyContextType | undefined>(undefined);

export const BabyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // Storage is ready before mounting. Do not rewrite profiles merely by mounting.
    const [family, setFamily] = useState<FamilyState | null>(() => {
        try {
            return readFamily(NativeStorage.getItem('nanapp_babies'), NativeStorage.getItem('nanapp_active_baby'));
        } catch (error) {
            console.error('Failed to load baby profiles', error);
            return null;
        }
    });
    const current=useRef(family),changing=useRef(false);
    const [isChangingBaby,setIsChangingBaby]=useState(false);

    if (!family) {
        return <div role="alert" className="p-6 text-slate-200 bg-slate-950">
            <h1 className="font-bold mb-2">No hemos podido abrir los perfiles</h1>
            <p>Los datos guardados se han conservado. Cierra y vuelve a abrir Nanapp. Si continúa, no borres los datos ni reinstales la aplicación.</p>
        </div>;
    }
    const commit=async(change:(previous:FamilyState)=>FamilyState):Promise<void>=>{
        if(changing.current)throw new Error('Espera a que termine el cambio de perfil.');
        const previous=current.current;
        if(!previous)throw new Error('No se han podido abrir los perfiles.');
        changing.current=true;setIsChangingBaby(true);
        try{
            const next=change(previous);
            if(next===previous)return;
            await persistFamilyDurably(NativeStorage,next,previous);
            current.current=next;
            setFamily(next);
        }finally{changing.current=false;setIsChangingBaby(false);}
    };
    const reportChange=(error:unknown)=>window.dispatchEvent(new CustomEvent('nanapp_toast',{detail:{message:error instanceof Error?error.message:'No se pudo cambiar el perfil.'}}));
    const addBaby = async(data: Omit<BabyProfile, 'id'>) => {
        const baby = { ...data, id: crypto.randomUUID() };
        await commit(prev=>({babies:[...prev.babies,baby],activeBabyId:prev.activeBabyId??baby.id}));
    };
    const updateBaby = async(id: string, updates: Partial<BabyProfile>) => {
        await commit(prev=>{
            if(!prev.babies.some(baby=>baby.id===id))throw new Error('Este perfil ya no está disponible.');
            return {...prev,babies:prev.babies.map(baby=>baby.id===id?{...baby,...updates,id:baby.id}:baby)};
        });
    };
    const removeBaby = (id: string) => {void commit(prev=>removeProfile(prev,id)).catch(reportChange);};
    const setActiveBabyId = (id: string) => {void commit(prev=>prev.activeBabyId!==id&&prev.babies.some(baby=>baby.id===id)?{...prev,activeBabyId:id}:prev).catch(reportChange);};
    return <BabyContext.Provider value={{ ...family,isChangingBaby,
        activeBaby: family.babies.find(baby => baby.id === family.activeBabyId) ?? null,
        addBaby, updateBaby, removeBaby, setActiveBabyId,
    }}>{children}</BabyContext.Provider>;
};
export const useBaby = () => {
    const context = useContext(BabyContext);
    if (!context) throw new Error('useBaby must be used within BabyProvider');
    return context;
};
