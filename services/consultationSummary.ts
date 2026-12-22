import type { BabyProfile } from './babyProfiles';
import { parseLogs } from './toolLogs';
import { parseTreatments,treatmentKey,treatmentInactive } from './treatments';
import { escapeXml } from './keepsake';
import { wrapKeepsakeText } from './keepsakeDetails';
import { localInputDate } from './recordDates';
export const CONSULTATION_SECTIONS={growth:'Medidas',meds:'Tratamientos y tomas anotadas',feeding:'Tomas y extracciones',solids:'Alimentos y observaciones',diapers:'Pañales',sleep:'Sueño',vaccines:'Administraciones de vacunas',notes:'Notas para la consulta'};
export type ConsultationSection=keyof typeof CONSULTATION_SECTIONS;
export interface ConsultationOptions {baby:BabyProfile;start:number;end:number;sections:ConsultationSection[];questions:string;now?:number}
const date=(at:number)=>new Date(at).toLocaleString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const day=(at:number)=>new Date(at).toLocaleDateString('es-ES');
const join=(...values:(string|number|undefined)[])=>values.filter(value=>value!==undefined&&value!=='').join(' · ');
export function consultationLines(read:(key:string)=>string|null, options:ConsultationOptions):string[] {
 const {baby,start,end,sections,questions}=options,now=options.now??Date.now();
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||start>now||!sections.length&& !questions.trim())throw new Error('Elige un periodo válido y algún contenido para el resumen.');
 const records=(tool:string)=>parseLogs<any>(read('dw_tool_data_'+tool)).filter(log=>log.babyId===baby.id&&log.timestamp>=Math.max(start,baby.birthDate)&&log.timestamp<end&&log.timestamp<=now);
 const lines=['RESUMEN PARA LA CONSULTA',baby.name,'Nacimiento: '+day(baby.birthDate),'Periodo: '+day(start)+' — '+day(end-1), 'Generado: '+date(now),'Registros familiares introducidos manualmente. Pueden estar incompletos; no son un informe médico ni una pauta verificada.'];
 if(baby.bornPreterm)lines.push('Nacimiento antes de término'+(baby.gestationalWeeks?' · '+baby.gestationalWeeks+' semanas completas de gestación':' · semanas no indicadas')+'. Las medidas se muestran sin comparación automática con curvas de término.');
 for(const section of sections){
  if(!Object.hasOwn(CONSULTATION_SECTIONS,section))throw new Error('Selección de contenido no válida.');
  lines.push('',CONSULTATION_SECTIONS[section].toLocaleUpperCase('es-ES'));
  const entries:string[]=[];
  if(section==='growth')for(const log of records('growth'))entries.push(join(day(log.timestamp),log.weightKg!==undefined?'Peso: '+log.weightKg+' kg':undefined,log.heightCm!==undefined?(log.heightMethod==='standing'?'Talla de pie: ':'Longitud: ')+log.heightCm+' cm'+(!log.heightMethod||log.heightMethod==='unknown'?' (método sin indicar)':''):undefined,log.headCm!==undefined?'Perímetro craneal: '+log.headCm+' cm':undefined));
  if(section==='meds'){
   for(const treatment of parseTreatments(read(treatmentKey(baby.id))))entries.push(join('Configuración actual transcrita (puede no corresponder al periodo)',treatment.name,treatment.presentation,treatment.concentration,treatment.dose?'Dosis anotada: '+treatment.dose+(treatment.doseUnit?' '+treatment.doseUnit:''):'Dosis sin anotar',treatment.instructions??treatment.frequency,treatmentInactive(treatment,localInputDate(now))?'Pausado o fecha de fin superada':'Sin pausa anotada',treatment.endsOn?'Fin anotado: '+treatment.endsOn:undefined));
   for(const log of records('meds'))entries.push(join(date(log.timestamp),log.medName,log.presentation,log.concentration,log.dose?'Dosis anotada: '+log.dose+(log.doseUnit?' '+log.doseUnit:''):'Dosis sin anotar',log.instructions,!log.treatmentId?'Registro anterior sin vincular':undefined));
  }
  if(section==='feeding'){
   const names:Record<string,string>={formula:'Fórmula',breastmilk:'Leche materna',cow:'Leche de vaca',water:'Agua',mixed:'Mezcla'};
   for(const log of records('bottle'))entries.push(join(date(log.timestamp),'Biberón',names[log.type]??log.type,log.amount+' '+log.unit));
   for(const log of records('breastfeeding'))entries.push(join(date(log.timestamp),'Lactancia',log.side==='L'?'Izquierda':'Derecha',Number.isFinite(log.durationSeconds)?Math.round(log.durationSeconds/60)+(log.manual?' min anotados manualmente':' min cronometrados'):'Sin tiempo anotado'));
   for(const log of records('pumping'))entries.push(join(date(log.timestamp),'Extracción',log.amountMl+' mL anotados'));
  }
  if(section==='solids')for(const log of records('solids'))entries.push(join(log.timeKnown?date(log.timestamp):day(log.timestamp)+' (hora sin indicar)',log.food,({love:'Le gustó',ok:'Lo aceptó',hate:'Lo rechazó',allergy:'Reacción observada, no diagnóstico'} as Record<string,string>)[log.reaction]??log.reaction,log.observedAt?'Observación: '+date(log.observedAt):undefined,log.notes));
  if(section==='diapers')for(const log of records('diapers'))entries.push(join(date(log.timestamp),({wet:'Orina',dirty:'Heces',mixed:'Orina y heces'} as Record<string,string>)[log.type]??log.type,log.color?'Color anotado: '+(({white:'Blanco',black:'Negro',red:'Rojo',green:'Verde',brown:'Marrón',mustard:'Mostaza'} as Record<string,string>)[log.color]??'Sin identificar'):undefined,log.notes));
  if(section==='sleep')for(const log of records('sleep'))entries.push(join(date(log.timestamp),log.endTime?'Hasta '+date(log.endTime):'Registro sin cierre',log.durationMinutes!==undefined?log.durationMinutes+' min anotados':undefined));
  if(section==='vaccines')for(const log of records('vaccines'))entries.push(join(date(log.timestamp),log.vaccineName,log.doseNumber?'Dosis anotada: '+log.doseNumber:undefined,log.batch?'Lote: '+log.batch:undefined,log.center,log.note));
  if(section==='notes')for(const log of records('pediatrician_notes'))entries.push(join(date(log.timestamp),log.category==='instruction'?'Indicación transcrita por la familia, sin verificar':'Observación o pregunta familiar',log.professional?'Fuente anotada: '+log.professional:undefined,log.title,log.content));
  lines.push(...(entries.length?entries:['Sin anotaciones incluidas en este periodo. No permite concluir ausencia de síntomas, tomas o tratamientos.']));
 }
 if(questions.trim())lines.push('','PREGUNTAS QUE QUIERO LLEVAR',questions.trim());
 return lines;
}
export function consultationPages(lines:string[]):string[] {
 const wrapped=lines.flatMap(line=>line?wrapKeepsakeText(line,88):['']);
 if(wrapped.length>4200)throw new Error('El resumen es demasiado largo. Reduce el periodo o el contenido seleccionado.');
 const chunks:string[][]=[];for(let i=0;i<wrapped.length;i+=42)chunks.push(wrapped.slice(i,i+42));
 return chunks.map((chunk,index)=>`<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="1584" viewBox="0 0 1120 1584"><rect width="1120" height="1584" fill="#ffffff"/><g font-family="Arial,sans-serif" fill="#172033"><text x="72" y="70" font-size="20" fill="#526176">NANAPP · REGISTROS FAMILIARES</text><path d="M72 92H1048" stroke="#c5ccd4"/>${chunk.map((line,row)=>`<text x="72" y="${135+row*31}" font-size="21" ${Array.from(line).reduce((width,char)=>width+(/[MW@#%\u3000-\uffff]/u.test(char)?1:/[il.,'\s]/u.test(char)?.3:.6),0)*21>976?'textLength="976" lengthAdjust="spacingAndGlyphs"':''}>${escapeXml(line)}</text>`).join('')}<path d="M72 1470H1048" stroke="#c5ccd4"/><text x="72" y="1504" font-size="17">Anotaciones personales, posiblemente incompletas. No es un informe médico.</text><text x="1048" y="1538" text-anchor="end" font-size="17">${index+1} / ${chunks.length}</text></g></svg>`);
}
