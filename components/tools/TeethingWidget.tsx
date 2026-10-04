import React, { useMemo, useState, useEffect } from 'react';
import { useToolData } from '../../services/hooks/useToolData';
import { TeethingLog } from './types';
import { Info, X, Settings, Check, Calendar, Trash2 } from 'lucide-react';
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
            onClick={onClick}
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
                <p className="text-slate-400">{def.months}</p>
            </div>
        </button>
    );
};

export const TeethingDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { logs } = useToolData<TeethingLog>('teething');
    const { activeBaby } = useBaby();

    // Count unique erupted teeth for active baby
    const { count, nextTooth } = useMemo(() => {
        let eruptedCount = 0;
        const processedIds = new Set();
        const babyLogs = activeBaby ? logs.filter(l => !l.babyId || l.babyId === activeBaby.id) : logs;

        babyLogs.forEach(log => {
            if (ALL_TEETH.some(t => t.id === log.toothId)) {
                if (!processedIds.has(log.toothId)) {
                    eruptedCount++;
                    processedIds.add(log.toothId);
                }
            }
        });

        // Predict next
        const babyAgeMonths = activeBaby ? (Date.now() - activeBaby.birthDate) / (1000 * 60 * 60 * 24 * 30.44) : 0;
        const next = ALL_TEETH.find(t => {
            if (processedIds.has(t.id)) return false;
            const parts = t.months.replace('m', '').split('-');
            return babyAgeMonths < parseInt(parts[1] || parts[0]);
        });

        return { count: eruptedCount, nextTooth: next };
    }, [logs, activeBaby]);

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <span className="font-bold text-rose-200">
                    {count} / 20
                </span>
                {nextTooth && (
                    <div className="text-[8px] font-black bg-rose-500/10 text-rose-400 px-1 rounded flex items-center gap-1 border border-rose-500/20">
                        <Calendar size={8} /> {nextTooth.id.includes('U') ? 'Sup' : 'Inf'}
                    </div>
                )}
            </div>
            <span className="text-[10px] opacity-70">
                Dientes
            </span>
        </div>
    );
};

export const TeethingFull: React.FC<{ onClose: () => void; onOpenSettings: () => void }> = ({ onClose, onOpenSettings }) => {
    const { logs, addLog, removeLog } = useToolData<TeethingLog>('teething');
    const { t } = useLanguage();
    const { babies, activeBaby, setActiveBabyId } = useBaby();

    // View State
    const [viewBabyId, setViewBabyId] = useState<string | null>(activeBaby?.id || null);
    const [selectedTooth, setSelectedTooth] = useState<ToothDef | null>(null);
    const [editDate, setEditDate] = useState<string>('');
    const [symptoms, setSymptoms] = useState<string>('');

    // Sync view with active
    useEffect(() => {
        if (activeBaby && !viewBabyId) setViewBabyId(activeBaby.id);
    }, [activeBaby]);

    const currentBaby = babies.find(b => b.id === viewBabyId) || babies[0];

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

    // Calculate Age in Months for expectations
    const babyAgeMonths = useMemo(() => {
        if (!currentBaby?.birthDate) return 0;
        const diff = Date.now() - currentBaby.birthDate;
        return diff / (1000 * 60 * 60 * 24 * 30.44);
    }, [currentBaby]);

    const getIsExpected = (tooth: ToothDef) => {
        if (getIsErupted(tooth)) return false;
        if (!babyAgeMonths) return false;
        try {
            const parts = tooth.months.replace('m', '').split('-');
            if (parts.length === 2) {
                const start = parseInt(parts[0]);
                const end = parseInt(parts[1]);
                return babyAgeMonths >= (start - 1) && babyAgeMonths <= (end + 2);
            }
        } catch (e) { return false; }
        return false;
    };

    const handleToothClick = (tooth: ToothDef) => {
        const log = getLogForTooth(tooth);
        if (log) {
            // Already erupted, prep edit
            const date = new Date(log.timestamp);
            setEditDate(date.toISOString().split('T')[0]);
        } else {
            // New
            setEditDate(new Date().toISOString().split('T')[0]);
        }
        setSelectedTooth(tooth);
    };

    const handleSaveTooth = () => {
        if (!selectedTooth) return;

        // Remove existing first (to update or toggle off)
        const existingLog = getLogForTooth(selectedTooth);
        if (existingLog && removeLog) {
            removeLog(l => l.timestamp === existingLog.timestamp);
        }

        // Add new log if we are saving (not deleting)
        // Wait, if I want to just delete, I should have a delete button.
        // This function assumes "Save" = "Erupted with this date".

        addLog({
            timestamp: new Date(editDate).getTime(),
            toothId: selectedTooth.id,
            babyId: currentBaby.id
        });

        if (navigator.vibrate) navigator.vibrate(50);
        setSelectedTooth(null);
    };

    const handleDeleteTooth = () => {
        if (!selectedTooth) return;
        const existingLog = getLogForTooth(selectedTooth);
        if (existingLog && removeLog) {
            removeLog(l => l.timestamp === existingLog.timestamp);
        }
        setSelectedTooth(null);
    };

    // Organized by arch
    const upperRight = ALL_TEETH.filter(t => t.jaw === 'upper' && t.side === 'right').sort((a, b) => b.position - a.position);
    const upperLeft = ALL_TEETH.filter(t => t.jaw === 'upper' && t.side === 'left').sort((a, b) => a.position - b.position);
    const lowerRight = ALL_TEETH.filter(t => t.jaw === 'lower' && t.side === 'right').sort((a, b) => b.position - a.position);
    const lowerLeft = ALL_TEETH.filter(t => t.jaw === 'lower' && t.side === 'left').sort((a, b) => a.position - b.position);

    if (!currentBaby) return null;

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
                        <button onClick={onOpenSettings} className="p-1.5 ml-auto rounded-full bg-slate-800 text-slate-500 hover:text-white border border-transparent hover:border-slate-700">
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

                {/* Info Section */}
                <div className="p-6 space-y-8 pb-24">
                    <section>
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                            {t('tool_teething_chart_title')}
                        </h4>
                        <div className="bg-slate-900 rounded-xl p-4 border border-white/5 space-y-3">
                            <div className="flex justify-between text-xs border-b border-white/5 pb-2 mb-2 font-bold text-slate-400">
                                <span>Diente</span>
                                <span>Meses (Aprox)</span>
                            </div>
                            {ALL_TEETH.filter(t => t.side === 'right').sort((a, b) => a.position - b.position || (a.jaw === 'upper' ? -1 : 1)).slice(0, 5).map((t) => (
                                <div key={t.label} className="flex justify-between text-sm text-slate-300">
                                    <span>{t.label}</span>
                                    <span className="text-pink-300 tabular-nums">{t.months}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>

            {/* Edit Modal */}
            {selectedTooth && (
                <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
                    <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-xs shadow-2xl space-y-4">
                        <div className="text-center">
                            <h3 className="text-lg font-bold text-white mb-1">{selectedTooth.label}</h3>
                            <p className="text-xs text-slate-400 uppercase tracking-wider">{selectedTooth.jaw === 'upper' ? t('jaw_upper') : 'Inferior'} · {selectedTooth.side === 'left' ? 'Izquierda' : 'Derecha'}</p>
                        </div>

                        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 flex flex-col gap-3">
                        <div className="space-y-3">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">{t('tool_teething_symptoms')}</label>
                            <div className="grid grid-cols-2 gap-2">
                                {[
                                    { id: 'drool', label: t('tool_teething_symptom_drool') },
                                    { id: 'irritability', label: t('tool_teething_symptom_irritability') },
                                    { id: 'fever', label: t('tool_teething_symptom_fever') },
                                    { id: 'biting', label: t('tool_teething_symptom_biting') }
                                ].map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => {
                                            const current = symptoms.split(', ').filter(Boolean);
                                            const next = current.includes(s.label) 
                                                ? current.filter(x => x !== s.label)
                                                : [...current, s.label];
                                            setSymptoms(next.join(', '));
                                        }}
                                        className={`px-3 py-2 rounded-xl text-[10px] font-bold border transition-all ${symptoms.includes(s.label) ? 'bg-amber-500 border-amber-400 text-white' : 'bg-slate-900 border-white/5 text-slate-400'}`}
                                    >
                                        {s.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">{t('tool_teething_eruption_date')}</label>
                            <input 
                                type="date" 
                                value={editDate} 
                                onChange={e => setEditDate(e.target.value)}
                                className="w-full bg-slate-900 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-amber-500"
                            />
                        </div>

                        <div className="flex gap-2 pt-2">
                            {getLogForTooth(selectedTooth) && (
                                <button
                                    onClick={handleDeleteTooth}
                                    className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors"
                                    title="Marcar como no salido"
                                >
                                    <Trash2 size={20} />
                                </button>
                            )}
                            <button
                                onClick={handleSaveTooth}
                                className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg shadow-rose-900/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                            >
                                <Check size={18} />
                                {getLogForTooth(selectedTooth) ? 'Actualizar' : 'Marcar Salido'}
                            </button>
                        </div>
                        <button onClick={() => setSelectedTooth(null)} className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-300 mt-2">
                            CANCELAR
                        </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
