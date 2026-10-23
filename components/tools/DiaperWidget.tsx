import { useRecordActions } from '../../services/hooks/useRecordActions';
import { localInputDate,parseRecordDate } from '../../services/recordDates';
import { sameRecord } from '../../services/toolLogs';
import React, { useState } from 'react';
import { Droplets, Disc, Check, History, Clock, Trash2, PieChart, AlertTriangle } from 'lucide-react';
import { useToolData } from '../../services/hooks/useToolData';
import { DiaperLog } from './types';
import { useLanguage } from '../../services/LanguageContext';
import { useBaby } from '../../services/BabyContext';
import { hoursSinceLastWet } from '../../services/toolLogs';

const getStoolColors = (t: any) => [
    { id: 'mustard', hex: '#EAB308', label: 'Mostaza' },
    { id: 'brown', hex: '#854D0E', label: t('diaper_color_brown') },
    { id: 'green', hex: '#22C55E', label: 'Verde' },
    { id: 'black', hex: '#171717', label: 'Negro' },
    { id: 'red', hex: '#EF4444', label: 'Rojo' },
    { id: 'white', hex: '#F5F5F5', label: 'Blanco' },
];

const getStoolTextures = (t: any) => [
    { id: 'liquid', label: t('diaper_texture_liquid'), icon: '💧' },
    { id: 'soft', label: t('diaper_texture_soft'), icon: '☁️' },
    { id: 'hard', label: 'Dura', icon: '🪨' },
];

export const DiaperDashboard: React.FC = () => {
  const { t } = useLanguage();
    const { activeBaby } = useBaby();
    const { getLatestLog } = useToolData<DiaperLog>('diapers', { babyId: activeBaby?.id ?? null });
    const latest = getLatestLog();
    const STOOL_COLORS = getStoolColors(t);

    if (!latest) return <span className="opacity-60">Sin registros</span>;

    const timeSince = (timestamp: number) => {
        const diff = Date.now() - timestamp;
        const mins = Math.floor(diff / 60000);
        const hours = Math.floor(mins / 60);
        if (hours > 0) return `${hours}h ${mins % 60}m`;
        return `${mins} min`;
    };

    const typeLabel = {
        wet: t('diaper_type_wet'),
        dirty: 'Caca',
        mixed: 'Ambos'
    }[latest.type];

    return (
        <div className="flex flex-col">
            <div className="flex items-center gap-2">
                <span className="font-bold text-amber-200 flex items-center gap-1">
                    {typeLabel}
                    {latest.color && (
                        <span className="w-2 h-2 rounded-full inline-block ml-1" style={{ backgroundColor: STOOL_COLORS.find(c => c.id === latest.color)?.hex || 'white' }}></span>
                    )}
                </span>
            </div>
            <span className="text-[10px] opacity-70">
                Hace {timeSince(latest.timestamp)}
            </span>
        </div>
    );
};

export const DiaperFull: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { t } = useLanguage();
    const { activeBaby } = useBaby();
    const {save,saving,error,setError,getLogsByDate,removeLog,logs}=useRecordActions<DiaperLog>('diapers');
    const [entryDate,setEntryDate]=useState(()=>localInputDate(Date.now(),true));
    const [historyDate,setHistoryDate]=useState(localInputDate);
    const [notes,setNotes]=useState('');
    const { logs: unassignedLogs } = useToolData<DiaperLog>('diapers', { babyId: null });
    const STOOL_COLORS = getStoolColors(t);
    const STOOL_TEXTURES = getStoolTextures(t);
    const [selectedType, setSelectedType] = useState<DiaperLog['type'] | null>(null);
    const [selectedColor, setSelectedColor] = useState<string | null>(null);
    const [selectedTexture, setSelectedTexture] = useState<string | null>(null);

    const handleQuickLog=async(type:DiaperLog['type'])=>{if(await save({type,timestamp:Date.now()}))setHistoryDate(localInputDate());};

    const hoursSinceWet = hoursSinceLastWet(logs);

    const handleSave=async()=>{
        if(!selectedType)return;const timestamp=parseRecordDate(entryDate);
        if(timestamp===null||activeBaby&&timestamp<activeBaby.birthDate){setError('Elige una fecha entre su nacimiento y ahora.');return;}
        if(await save({timestamp,type:selectedType,color:selectedColor||undefined,texture:selectedTexture||undefined,notes:notes.trim()})){setSelectedType(null);setSelectedColor(null);setSelectedTexture(null);setHistoryDate(entryDate.slice(0,10));setNotes('');setEntryDate(localInputDate(Date.now(),true));}
    };
    const handleDelete=(log:DiaperLog)=>removeLog(record=>sameRecord(record,log));
    const history=getLogsByDate(new Date(`${historyDate}T00:00`));
    const todayHistory=getLogsByDate(new Date());

    // Stats
    const wetCount = todayHistory.filter(l => l.type === 'wet' || l.type === 'mixed').length;
    const dirtyCount = todayHistory.filter(l => l.type === 'dirty' || l.type === 'mixed').length;

    return (
        <div className="flex flex-col h-full bg-slate-950 p-6 overflow-y-auto">
            <h2 className="text-xl font-bold text-amber-50 mb-6 text-center font-['Outfit']">{t('new_diaper_title')}</h2>
            <p className="text-sm text-slate-300 mb-4 text-center">
                {activeBaby ? `Registros de ${activeBaby.name}` : 'Sin perfil seleccionado: los registros se guardarán sin asignar.'}
            </p>
            {activeBaby && unassignedLogs.length > 0 && (
                <details className="mb-4 p-4 rounded-2xl bg-slate-900 text-sm text-slate-300">
                    <summary className="cursor-pointer">Registros anteriores sin asignar ({unassignedLogs.length})</summary>
                    <p className="mt-2 text-xs">Se conservan aparte porque no sabemos a qué bebé pertenecen. No se incluyen en los totales de {activeBaby.name}.</p>
                    <ul className="mt-3 space-y-2 max-h-48 overflow-y-auto">
                        {unassignedLogs.map((log, index) => <li key={`${log.timestamp}-${index}`}>
                            {new Date(log.timestamp).toLocaleString()} · {log.type === 'wet' ? 'Pipí' : log.type === 'dirty' ? 'Caca' : 'Ambos'}
                        </li>)}
                    </ul>
                </details>
            )}

            {/* Quick Log Shortcuts */}
            <div className="bg-slate-900 border border-white/5 rounded-3xl p-4 mb-6 space-y-3">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">{t('quick_log_subtitle')}</p>
                <div className="flex gap-2">
                    <button 
                        onClick={() => handleQuickLog('wet')}
                        className="flex-1 py-3 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 rounded-2xl text-xs font-black text-blue-200 uppercase tracking-wide active:scale-95 transition-all"
                    >
                        {t('quick_wet_btn')}
                    </button>
                    <button 
                        onClick={() => handleQuickLog('dirty')}
                        className="flex-1 py-3 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 rounded-2xl text-xs font-black text-amber-200 uppercase tracking-wide active:scale-95 transition-all"
                    >
                        {t('quick_dirty_btn')}
                    </button>
                    <button 
                        onClick={() => handleQuickLog('mixed')}
                        className="flex-1 py-3 bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 rounded-2xl text-xs font-black text-orange-200 uppercase tracking-wide active:scale-95 transition-all"
                    >
                        🌀 Ambos
                    </button>
                </div>
            </div>

            {/* Type Selection */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                <button
                    onClick={() => setSelectedType('wet')}
                    className={`aspect-square rounded-3xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${selectedType === 'wet'
                            ? 'bg-blue-500/20 border-blue-400 text-blue-300 scale-105 shadow-lg shadow-blue-500/20'
                            : 'bg-slate-900 border-white/5 text-slate-500 hover:bg-slate-800'
                        }`}
                >
                    <Droplets size={32} />
                    <span className="text-sm font-bold">Pí</span>
                </button>

                <button
                    onClick={() => setSelectedType('dirty')}
                    className={`aspect-square rounded-3xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${selectedType === 'dirty'
                            ? 'bg-amber-600/20 border-amber-500 text-amber-300 scale-105 shadow-lg shadow-amber-500/20'
                            : 'bg-slate-900 border-white/5 text-slate-500 hover:bg-slate-800'
                        }`}
                >
                    <Disc size={32} />
                    <span className="text-sm font-bold">Caca</span>
                </button>

                <button
                    onClick={() => setSelectedType('mixed')}
                    className={`aspect-square rounded-3xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${selectedType === 'mixed'
                            ? 'bg-orange-500/20 border-orange-400 text-orange-300 scale-105 shadow-lg shadow-orange-500/20'
                            : 'bg-slate-900 border-white/5 text-slate-500 hover:bg-slate-800'
                        }`}
                >
                    <div className="flex">
                        <Droplets size={20} className="-mr-1" />
                        <Disc size={20} />
                    </div>
                    <span className="text-sm font-bold">Ambos</span>
                </button>
            </div>

            {/* Color & Texture Palette (Show if Dirty or Mixed) */}
            {(selectedType === 'dirty' || selectedType === 'mixed') && (
                <div className="space-y-6 animate-[fade-in_0.3s_ease-out] mb-8">
                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 text-center">Color de las heces</p>
                        <div className="flex justify-between px-2 bg-slate-900/50 p-4 rounded-[2rem] border border-white/5">
                            {STOOL_COLORS.map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => setSelectedColor(c.id)}
                                    className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-transform ${selectedColor === c.id ? 'scale-125 border-white shadow-xl' : 'border-transparent scale-100 opacity-70'
                                        }`}
                                    style={{ backgroundColor: c.hex }}
                                    title={c.label}
                                >
                                    {selectedColor === c.id && <Check size={16} className={c.id === 'white' ? 'text-black' : 'text-white'} />}
                                </button>
                            ))}
                        </div>
                        <div className="bg-slate-900 border border-white/5 rounded-2xl p-4 space-y-3 mt-4">
                            <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('tool_diaper_color_legend')}</h4>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#EAB308]"></div>
                                    <span className="text-[10px] text-slate-400">{t('tool_diaper_color_mustard')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#15803d]"></div>
                                    <span className="text-[10px] text-slate-400">{t('tool_diaper_color_alert')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#b91c1c]"></div>
                                    <span className="text-[10px] text-slate-400">{t('tool_diaper_color_blood')}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3 text-center">Textura</p>
                        <div className="grid grid-cols-3 gap-2">
                            {STOOL_TEXTURES.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => setSelectedTexture(t.id)}
                                    className={`py-3 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${selectedTexture === t.id 
                                        ? 'bg-amber-500/20 border-amber-500 text-amber-200' 
                                        : 'bg-slate-900 border-white/5 text-slate-500'}`}
                                >
                                    <span className="text-xl">{t.icon}</span>
                                    <span className="text-[10px] font-bold uppercase">{t.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="mb-8 p-4 rounded-3xl bg-slate-900 text-xs text-slate-300">
                {hoursSinceWet === null
                    ? 'Todavía no hay un pañal húmedo registrado en este historial.'
                    : `Último pañal húmedo registrado hace ${Math.floor(hoursSinceWet)} h y ${Math.floor((hoursSinceWet % 1) * 60)} min.`}
                <p className="mt-1 text-slate-400">Este historial solo refleja lo que has anotado.</p>
            </div>

            <label className="block text-sm text-slate-300 mb-4">Fecha y hora del cambio<input aria-label="Fecha y hora del cambio de pañal" type="datetime-local" max={localInputDate(Date.now(),true)} min={activeBaby?localInputDate(activeBaby.birthDate,true):undefined} value={entryDate} onChange={event=>setEntryDate(event.target.value)} className="app-input mt-2"/></label>
            <label className="block text-sm text-slate-300 mb-4">Una nota, si quieres<textarea aria-label="Nota del pañal" value={notes} maxLength={2000} rows={2} onChange={event=>setNotes(event.target.value)} className="app-input mt-2"/></label>
            {error&&<p role="alert" className="text-sm text-red-200 mb-4">{error}</p>}
            {/* Save Button */}
            <button
                disabled={!selectedType||saving}
                onClick={()=>void handleSave()}
                className={`w-full py-4 rounded-2xl font-bold text-lg transition-all mb-8 ${selectedType
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-[1.02]'
                        : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                    }`}
            >
                Guardar Registro
            </button>

            {/* Stats Summary */}
            {history.length > 0 && (
                <div className="mb-6 flex gap-4 animate-[fade-in_0.3s]">
                    <div className="flex-1 bg-slate-900/50 rounded-2xl p-4 flex items-center justify-between border border-white/5">
                        <div className="flex items-center gap-2">
                            <Droplets size={16} className="text-blue-400" />
                            <span className="text-sm font-bold text-slate-300">{t('wet_today_label')}</span>
                        </div>
                        <span className="text-xl font-bold text-blue-400">{wetCount}</span>
                    </div>
                    <div className="flex-1 bg-slate-900/50 rounded-2xl p-4 flex items-center justify-between border border-white/5">
                        <div className="flex items-center gap-2">
                            <Disc size={16} className="text-amber-400" />
                            <span className="text-sm font-bold text-slate-300">Caca Hoy</span>
                        </div>
                        <span className="text-xl font-bold text-amber-400">{dirtyCount}</span>
                    </div>
                </div>
            )}

            {/* History */}
            <div className="flex-1 mt-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <History size={12} />
                    Historial del día
                </h3>
                <label className="block text-sm text-slate-300 mb-4">Consultar otro día<input aria-label="Día del historial de pañales" type="date" max={localInputDate()} value={historyDate} onChange={event=>setHistoryDate(event.target.value)} className="app-input mt-2"/></label>
                <div className="space-y-3 pb-8">
                    {history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 bg-slate-900/30 rounded-3xl border border-white/5 border-dashed">
                            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                                <Check size={32} className="text-slate-500" />
                            </div>
                            <p className="text-slate-400 font-bold">{t('no_diapers_logged')}</p>
                            <p className="text-xs text-slate-500 mt-1">Los cambios que anotes aparecerán aquí.</p>
                        </div>
                    ) : (
                        history.map((log, i) => (
                            <div key={i} className="group flex items-center justify-between p-4 bg-slate-900/50 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className={`p-3 rounded-xl shadow-inner ${log.type === 'wet' ? 'text-blue-400 bg-blue-500/10' : 'text-amber-400 bg-amber-500/10'}`}>
                                        {log.type === 'wet' ? <Droplets size={20} /> : <Disc size={20} />}
                                    </div>
                                    <div>
                                        <span className="text-sm font-bold text-slate-200 capitalize flex items-center gap-2">
                                            {log.type === 'mixed' ? t('diaper_type_mixed') : (log.type === 'wet' ? 'Pí' : 'Caca')}
                                            {log.color && (
                                                <span
                                                    className="w-3 h-3 rounded-full border border-white/20 shadow-sm"
                                                    style={{ backgroundColor: STOOL_COLORS.find(c => c.id === log.color)?.hex }}
                                                />
                                            )}
                                        </span>
                                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                            <Clock size={10} />
                                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleDelete(log)}
                                    className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
