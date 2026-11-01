import React, { useState } from 'react';
import type { BabyProfile } from '../services/babyProfiles';
import { profileEntry } from '../services/profileEntry';
import { localInputDate } from '../services/recordDates';

export const BabyProfileForm:React.FC<{onSave:(baby:Omit<BabyProfile,'id'>)=>void;onCancel?:()=>void;initial?:BabyProfile}>=({onSave,onCancel,initial})=>{
    const [name,setName]=useState(initial?.name??''),[date,setDate]=useState(initial?localInputDate(initial.birthDate):'');
    const [gender,setGender]=useState<BabyProfile['gender']>(initial?.gender??'unknown');
    const [preterm,setPreterm]=useState(initial?.bornPreterm===true),[weeks,setWeeks]=useState(initial?.gestationalWeeks?.toString()??'');
    const [error,setError]=useState('');
    return <form className="space-y-4 w-full text-left" onSubmit={event=>{event.preventDefault();try{const value=profileEntry(name,date,gender,Date.now(),{bornPreterm:preterm,gestationalWeeks:weeks});if(initial&&date===localInputDate(initial.birthDate))value.birthDate=initial.birthDate;onSave(value);setError('');}catch(error){setError(error instanceof Error?error.message:'No se pudo guardar el perfil.');}}}>
        <label className="block text-sm text-slate-300">Nombre del bebé<input aria-label="Nombre del bebé" value={name} maxLength={90} autoComplete="off" onChange={event=>setName(event.target.value)} placeholder="Ej. Lucía" className="app-input mt-2" required/></label>
        <label className="block text-sm text-slate-300">Fecha de nacimiento<input aria-label="Fecha de nacimiento" type="date" value={date} max={localInputDate()} onChange={event=>setDate(event.target.value)} className="app-input mt-2" required/></label>
        <label className="block text-sm text-slate-300">Referencia para las curvas<select value={gender} onChange={event=>setGender(event.target.value as BabyProfile['gender'])} className="app-input mt-2"><option value="unknown">Prefiero dejarlo sin indicar</option><option value="girl">Niña</option><option value="boy">Niño</option></select></label>
        <p className="text-xs text-slate-400">Es opcional. Sin referencia se mostrarán sus medidas, sin curvas de percentiles.</p>
        <label className="flex items-start gap-3 text-sm text-slate-300"><input type="checkbox" checked={preterm} onChange={e=>setPreterm(e.target.checked)} className="mt-1"/>Nació antes de término (opcional)</label>
        {preterm&&<label className="block text-sm text-slate-300">Semanas completas de gestación, si las conoces<input aria-label="Semanas de gestación" inputMode="numeric" type="number" min="20" max="36" value={weeks} onChange={e=>setWeeks(e.target.value)} className="app-input mt-2"/></label>}
        <p className="text-xs text-slate-400">Si nació antes de término, mostraremos sus medidas sin compararlas automáticamente con curvas de bebés a término. Este dato se guarda solo en el dispositivo.</p>
        {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
        <div className="flex gap-3">{onCancel&&<button type="button" onClick={onCancel} className="app-button-secondary flex-1">Cancelar</button>}<button type="submit" className="app-button-primary flex-1">Guardar perfil</button></div>
    </form>;
};
