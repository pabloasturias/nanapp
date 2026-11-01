import type { BabyProfile } from './babyProfiles';
import { ageMonth } from './babyStory';

export interface CareMessage {title:string;text:string;source?:{title:string;url:string}}
const drinks={title:'NHS · Bebidas por etapa',url:'https://www.nhs.uk/baby/weaning-and-feeding/drinks-and-cups-for-babies-and-young-children/'};
export function ageMonthsAt(birth:number|undefined, at:number):number|null {
    if(!Number.isFinite(birth)||!Number.isFinite(at)||at<birth!)return null;
    return ageMonth(birth!,at);
}
export function bottleCare(type:string,birth:number|undefined,at:number):CareMessage|null {
    const age=ageMonthsAt(birth,at);
    if(type==='cow'&&(age===null||age<12))return {title:'Leche de vaca como bebida',text:'Antes de los 12 meses no se recomienda como bebida principal en sustitución de la leche materna o fórmula. Esto es distinto de usarla en la preparación de alimentos. Si hay una indicación individual, consulta con su profesional. Puedes registrar lo que ocurrió.',source:drinks};
    if(type==='water'&&(age===null||age<6))return {title:'El agua depende de su etapa',text:'Antes de alrededor de seis meses, el agua no sustituye las tomas de leche ni se ofrece de rutina. Consulta las circunstancias particulares con su profesional. El agua usada para preparar correctamente una fórmula no es una toma de agua aparte.',source:drinks};
    if(type==='mixed')return {title:'Qué estás registrando',text:'«Mezcla» describe leche materna y fórmula ya preparada en una toma. No indica añadir polvo de fórmula directamente a leche materna. Prepara la fórmula por separado según sus instrucciones y la orientación de tu profesional.',source:drinks};
    return null;
}
export function stoolCare(color:string|null):CareMessage|null {
    const source={title:'AAP · Colores de las heces',url:'https://www.healthychildren.org/English/ages-stages/baby/Pages/The-Many-Colors-of-Poop.aspx'};
    if(color==='white')return {title:'Heces blancas o muy pálidas',text:'Contacta con su pediatra hoy para que las valore. No esperes a repetir el registro. Si el bebé se encuentra mal, busca atención urgente. El selector de color no identifica la causa.',source};
    if(color==='red')return {title:'Rojo o sangre aparente',text:'Consulta con su pediatra para valorar lo observado. Si hay sangrado abundante, decaimiento marcado o el bebé se encuentra mal, busca atención urgente. Algunos alimentos cambian el color, pero Nanapp no puede distinguirlo.',source};
    if(color==='black')return {title:'Negro: importa el contexto',text:'El meconio de los primeros días suele ser oscuro. Fuera de ese contexto, las heces negras merecen consulta con su pediatra. Si el bebé se encuentra mal, busca atención urgente; no asumas una causa por el color.',source};
    if(color==='green')return {title:'Un color no es un diagnóstico',text:'Hay tonos verdes habituales en las heces. El color por sí solo no confirma que todo vaya bien. Consulta si hay sangre, otros cambios que preocupan o el bebé se encuentra mal.',source};
    return null;
}
export function growthCautions(entry:{weightKg?:number;heightCm?:number;headCm?:number}, previous?:{weightKg?:number;heightCm?:number;headCm?:number}):string[] {
    const fields=[['weightKg','peso en kg',.5,80,2],['heightCm','longitud/talla en cm',20,180,20],['headCm','perímetro en cm',15,80,10]] as const;
    return fields.filter(([field,,min,max,jump])=>entry[field]!==undefined&&(entry[field]!<min||entry[field]!>max||previous?.[field]!==undefined&&Math.abs(entry[field]!-previous[field]!)>jump)).map(([,label])=>`Revisa el ${label}: podría haber una diferencia de unidad o transcripción. Puedes confirmar el dato si es correcto.`);
}
export function referenceAllowed(baby:Pick<BabyProfile,'gender'|'bornPreterm'>):boolean {return baby.gender!=='unknown'&&baby.bornPreterm!==true;}
export function personalWaterGoal(saved:string|null):number|null {const value=saved===null?NaN:Number(saved);return Number.isFinite(value)&&value>0?value:null;}
