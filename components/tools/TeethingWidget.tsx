import { GuideTip } from '../CareNotice';
import { RecordDialog } from '../RecordDialog';
import { ProfileNeeded } from './ToolEmptyState';
import { useRecordActions } from '../../services/hooks/useRecordActions';
import { localInputDate,parseRecordDate } from '../../services/recordDates';
import { sameRecord } from '../../services/toolLogs';
import React, { useMemo, useState, useEffect } from 'react';
import { useBabyToolData as useToolData } from '../../services/hooks/useBabyToolData';
import { TeethingLog } from './types';
import { Settings } from 'lucide-react';
import { useLanguage } from '../../services/LanguageContext';
import { useBaby } from '../../services/BabyContext';

// Tooth Definitions
type ToothType = 'incisor' | 'canine' | 'molar';
type Jaw = 'upper' | 'lower';
type Side = 'left' | 'right';

interface ToothDef {
    id: string; // Specific ID: "UL1", "LR2", etc.
    label: string;
    type: ToothType;
    jaw: Jaw;
    side: Side;
    position: number; // 1 (center) to 5 (back)
    months: string; // Average eruption time
    oldGroupId?: string; // For backward compatibility
}

// Generate the 20 primary teeth
const generateTeeth = (): ToothDef[] => {
    const teeth: ToothDef[] = [];
    const quadrants: { jaw: Jaw; side: Side; prefix: string }[] = [
        { jaw: 'upper', side: 'right', prefix: 'UR' },
        { jaw: 'upper', side: 'left', prefix: 'UL' },
        { jaw: 'lower', side: 'right', prefix: 'LR' },
        { jaw: 'lower', side: 'left', prefix: 'LL' },
    ];

    quadrants.forEach(({ jaw, side, prefix }) => {
        for (let i = 1; i <= 5; i++) {
            let type: ToothType = 'incisor';
            let label = '';
            let months = '';
            let oldGroupId = '';

            if (i === 1) {
                label = 'Incisivo Central';
                months = jaw === 'lower' ? '6-10m' : '8-12m';
                oldGroupId = jaw === 'upper' ? 'inc_up' : 'inc_low';
            } else if (i === 2) {
                label = 'Incisivo Lateral';
                months = jaw === 'lower' ? '10-16m' : '9-13m';
                oldGroupId = jaw === 'upper' ? 'lat_up' : 'lat_low';
            } else if (i === 3) {
                type = 'canine';
                label = 'Canino';
                months = '16-22m'; // Roughly same for both
                oldGroupId = 'can';
            } else if (i === 4) {
                type = 'molar';
                label = 'Primer Molar';
                months = '13-19m';
                oldGroupId = 'mol_1';
            } else if (i === 5) {
                type = 'molar';
                label = 'Segundo Molar';
                months = '25-33m';
                oldGroupId = 'mol_2';
            }

            teeth.push({
                id: `${prefix}${i}`,
                label,
                type,
                jaw,
                side,
                position: i,
                months,
                oldGroupId
            });
        }
    });
    return teeth;
};

const ALL_TEETH = generateTeeth();

// Visual Component for a single tooth
const VisualTooth: React.FC<{
    def: ToothDef;
    isErupted: boolean;
    isExpected?: boolean; // New prop
    onClick: () => void;
}> = ({ def, isErupted, isExpected, onClick }) => {
    // Widths
    const width = def.type === 'molar' ? 45 : def.type === 'canine' ? 35 : 30;
    const height = def.type === 'molar' ? 40 : 45;

    // Color
    const baseColor = isErupted ? '#F472B6' : isExpected ? '#451a03' : '#334155'; // Pink | Amber-900 | Slate-700
    const borderColor = isErupted ? '#FBCFE8' : isExpected ? '#f59e0b' : '#475569'; // Pink | Amber-500 | Slate-600
    const opacity = isErupted ? 1 : isExpected ? 0.8 : 0.4; // Highlight expected

    return (
        <button
            onClick={onClick} aria-label={`${def.label} ${def.jaw==='upper'?'superior':'inferior'} ${def.side==='left'?'izquierdo':'derecho'}${isErupted?', registrado':''}`} aria-pressed={isErupted}
            className="flex flex-col items-center justify-center transition-all duration-300 relative group"
            style={{
                width: `${width}px`,
                height: `${height}px`,
            }}
        >
            <div
                className={`w-full h-full rounded-lg border-2 shadow-lg transition-all duration-300 ${isErupted ? 'shadow-pink-500/20 scale-105' : 'shadow-none'}`}
                style={{
                    backgroundColor: baseColor,
                    borderColor: borderColor,
                    opacity: opacity,
                    borderRadius: def.type === 'incisor' ? '4px 4px 12px 12px' : def.type === 'canine' ? '4px 4px 20px 20px' : '8px',
                    // Flip radius for lower jaw
                    ...(def.jaw === 'lower' ? {
                        borderRadius: def.type === 'incisor' ? '12px 12px 4px 4px' : def.type === 'canine' ? '20px 20px 4px 4px' : '8px'
                    } : {})
                }}
            >
                {/* Gloss effect */}
                <div className="absolute top-1 left-1 right-1 h-1/3 bg-white/10 rounded-full blur-[1px]"></div>
            </div>

            {/* Tooltip-ish info on hover/active */}
            <div className="absolute opacity-0 group-hover:opacity-100 bg-slate-900 border border-slate-700 text-white text-[10px] p-2 rounded pointer-events-none z-50 -bottom-12 w-24 text-center shadow-xl transition-opacity">
                <p className="font-bold text-pink-200">{def.label}</p>

            </div>
        </button>
    );
};

export const TeethingDashboard:React.FC=()=>{const {logs}=useToolData<TeethingLog>('teething');const count=new Set(logs.map(log=>log.toothId)).size;return <span>{count} {count===1?'diente anotado':'dientes anotados'}</span>;};

export const TeethingFull: React.FC<{ onClose: () => void; onOpenSettings: () => void }> = ({ onOpenSettings }) => {
    const {logs,removeLog,save,saving,error,reset}=useRecordActions<TeethingLog>('teething');
    const { t } = useLanguage();
    const { babies, activeBaby, setActiveBabyId } = useBaby();

    // View State
    const [viewBabyId, setViewBabyId] = useState<string | null>(activeBaby?.id || null);
    const [saveError,setSaveError]=useState('');
    const [selectedTooth, setSelectedTooth] = useState<ToothDef | null>(null);
    const [removing,setRemoving]=useState(false);
    const [editDate, setEditDate] = useState<string>('');
    const [symptoms, setSymptoms] = useState<string>('');

    // Sync view with active
    useEffect(() => {
        if (activeBaby) setViewBabyId(activeBaby.id);
    }, [activeBaby]);

    const currentBaby = activeBaby || babies[0];

    // Filter logs for view baby
    const babyLogs = useMemo(() => {
        if (!currentBaby) return [];
        return logs.filter(l => !l.babyId || l.babyId === currentBaby.id);
    }, [logs, currentBaby]);

    const getIsErupted = (tooth: ToothDef) => {
        return babyLogs.some(l => l.toothId === tooth.id || l.toothId === tooth.oldGroupId);
    };

    // Get existing log for selected tooth
    const getLogForTooth = (tooth: ToothDef) => {
        return babyLogs.find(l => l.toothId === tooth.id || l.toothId === tooth.oldGroupId);
    };

    const getIsExpected=(_tooth:ToothDef)=>false;

    const handleToothClick = (tooth: ToothDef) => {
        reset();setSaveError('');
        const log = getLogForTooth(tooth);
        if (log) {
            // Already erupted, prep edit
            setEditDate(localInputDate(log.timestamp));setSymptoms(log.symptoms??'');
        } else {
            // New
            setEditDate(localInputDate());setSymptoms('');
        }
        setSelectedTooth(tooth);
    };

    const handleSaveTooth=async()=>{
        if(!selectedTooth)return;
        const timestamp=parseRecordDate(editDate);
        if(timestamp===null||timestamp<currentBaby.birthDate){setSaveError('Elige una fecha entre su nacimiento y hoy.');return;}
        const existing=getLogForTooth(selectedTooth),entry={timestamp,toothId:selectedTooth.id,symptoms,babyId:currentBaby.id};
        if(!await save(entry,existing))return;
        setSaveError('');setSelectedTooth(null);
    };

    const handleDeleteTooth = async () => {
        if (!selectedTooth||saving||removing) return;
        const existingLog = getLogForTooth(selectedTooth);
        setRemoving(true);
        try{
            if(existingLog&&!await removeLog(record=>sameRecord(record,existingLog))){setSaveError('No se ha podido confirmar la retirada. Revisa el historial y los registros retirados antes de repetirla.');return;}
            setSelectedTooth(null);
        }finally{
            setRemoving(false);
        }
    };

    // Organized by arch
    const upperRight = ALL_TEETH.filter(t => t.jaw === 'upper' && t.side === 'right').sort((a, b) => b.position - a.position);
    const upperLeft = ALL_TEETH.filter(t => t.jaw === 'upper' && t.side === 'left').sort((a, b) => a.position - b.position);
    const lowerRight = ALL_TEETH.filter(t => t.jaw === 'lower' && t.side === 'right').sort((a, b) => b.position - a.position);
    const lowerLeft = ALL_TEETH.filter(t => t.jaw === 'lower' && t.side === 'left').sort((a, b) => a.position - b.position);

    if (!currentBaby) return <ProfileNeeded/>;

    return (
        <div className="flex flex-col h-full bg-slate-950 relative">

            {/* Sticky Header: Baby Selector */}
            <div className="bg-slate-900/95 backdrop-blur-md border-b border-white/5 pb-2 sticky top-0 z-30 shadow-md">
                <div className="px-4 py-3 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">{t('baby_label')}</span>
                        {babies.map(baby => (
                            <button
                                key={baby.id}
                                onClick={() => {
                                    setViewBabyId(baby.id);
                                    setActiveBabyId(baby.id);
                                }}
                                className={`relative pl-1.5 pr-3.5 py-1.5 rounded-full border transition-all flex items-center gap-2 ${viewBabyId === baby.id
                                    ? 'bg-rose-600 border-rose-500 text-white shadow-md'
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                                    }`}
                            >
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold ${baby.gender === 'girl' ? 'bg-pink-100/20 text-pink-100' : 'bg-blue-100/20 text-blue-100'}`}>
                                    {baby.name[0].toUpperCase()}
                                </div>
                                <span className="text-xs font-bold">{baby.name}</span>
                            </button>
                        ))}
                        <button aria-label="Abrir ajustes del perfil" onClick={onOpenSettings} className="p-1.5 ml-auto rounded-full bg-slate-800 text-slate-500 hover:text-white border border-transparent hover:border-slate-700">
                            <Settings size={14} />
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto w-full">
                <div className="flex flex-col items-center justify-center p-4 min-h-[400px]">
                    {/* Mouth Container */}
                    <div className="relative flex flex-col gap-12 scale-[0.85] sm:scale-100 origin-center select-none pt-8">

                        {/* Upper Arch */}
                        <div className="relative">
                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-600 tracking-widest uppercase">Maxilar Superior</div>
                            <div className="flex justify-center gap-1.5 items-end rounded-b-[4rem] px-8 pb-4">
                                <div className="flex gap-1.5 items-end translate-y-2">
                                    {upperRight.map(t => (
                                        <div key={t.id} className={`transform ${t.position === 5 ? 'translate-y-8 rotate-[-15deg]' : t.position >= 3 ? 'translate-y-2 rotate-[-5deg]' : ''}`}>
                                            <VisualTooth def={t} isErupted={getIsErupted(t)} isExpected={getIsExpected(t)} onClick={() => handleToothClick(t)} />
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-1.5 items-end translate-y-2">
                                    {upperLeft.map(t => (
                                        <div key={t.id} className={`transform ${t.position === 5 ? 'translate-y-8 rotate-[15deg]' : t.position >= 3 ? 'translate-y-2 rotate-[5deg]' : ''}`}>
                                            <VisualTooth def={t} isErupted={getIsErupted(t)} isExpected={getIsExpected(t)} onClick={() => handleToothClick(t)} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Lower Arch */}
                        <div className="relative">
                            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-600 tracking-widest uppercase">{t('jaw_label')}</div>
                            <div className="flex justify-center gap-1.5 items-start rounded-t-[4rem] px-8 pt-4">
                                <div className="flex gap-1.5 items-start -translate-y-2">
                                    {lowerRight.map(t => (
                                        <div key={t.id} className={`transform ${t.position === 5 ? '-translate-y-8 rotate-[15deg]' : t.position >= 3 ? '-translate-y-2 rotate-[5deg]' : ''}`}>
                                            <VisualTooth def={t} isErupted={getIsErupted(t)} isExpected={getIsExpected(t)} onClick={() => handleToothClick(t)} />
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-1.5 items-start -translate-y-2">
                                    {lowerLeft.map(t => (
                                        <div key={t.id} className={`transform ${t.position === 5 ? '-translate-y-8 rotate-[-15deg]' : t.position >= 3 ? '-translate-y-2 rotate-[-5deg]' : ''}`}>
                                            <VisualTooth def={t} isErupted={getIsErupted(t)} isExpected={getIsExpected(t)} onClick={() => handleToothClick(t)} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4"><GuideTip id="oral" title="Cuidar sus dientes desde el primero"/></div><p className="p-5 text-sm text-slate-400">Toca un diente para guardar cuándo lo viste por primera vez. Sus fechas se añadirán a la historia mes a mes. Los registros anteriores se conservan.</p>
            </div>

            {selectedTooth&&<RecordDialog title={selectedTooth.label} onClose={()=>!saving&&!removing&&setSelectedTooth(null)} onSave={()=>void handleSaveTooth()} saving={saving||removing} saveLabel="Guardar diente">
                <p className="text-sm text-slate-400">{selectedTooth.jaw==='upper'?'Superior':'Inferior'} · {selectedTooth.side==='left'?'Izquierdo':'Derecho'}</p>
                <label className="block text-sm text-slate-300">Cuándo lo viste<input aria-label="Fecha en que salió el diente" min={localInputDate(currentBaby.birthDate)} max={localInputDate()} type="date" value={editDate} onChange={event=>setEditDate(event.target.value)} className="app-input mt-2"/></label>
                <label className="block text-sm text-slate-300">Qué quieres recordar<textarea aria-label="Recuerdo del diente" rows={4} maxLength={2000} value={symptoms} onChange={event=>setSymptoms(event.target.value)} placeholder="Lo descubrimos mientras sonreías…" className="app-input mt-2"/></label>
                {(saveError||error)&&<p role="alert" className="text-sm text-red-200">{saveError||error}</p>}
                {getLogForTooth(selectedTooth)&&<button type="button" disabled={saving||removing} onClick={()=>void handleDeleteTooth()} className="app-button-secondary">{removing?'Retirando…':'Retirar este registro'}</button>}
            </RecordDialog>}

        </div>
    );
};
