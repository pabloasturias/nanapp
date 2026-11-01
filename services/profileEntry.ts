import type { BabyProfile } from './babyProfiles';
import { parseRecordDate } from './recordDates';

export function profileEntry(name: string, date: string, gender: BabyProfile['gender'], now = Date.now(), birth?:{bornPreterm?:boolean;gestationalWeeks?:string}): Omit<BabyProfile,'id'> {
    const clean=name.trim().replace(/\s+/g,' ');
    if (!clean || Array.from(clean).length>60) throw new Error('Escribe un nombre de hasta 60 caracteres.');
    const birthDate=parseRecordDate(date,now);
    if(birthDate===null)throw new Error('Elige una fecha de nacimiento válida, que no sea futura.');
    if(!['boy','girl','unknown'].includes(gender))throw new Error('Elige una opción para la referencia de crecimiento.');
    const weeks=birth?.gestationalWeeks?.trim()?Number(birth.gestationalWeeks):undefined;
    if(birth?.bornPreterm&&weeks!==undefined&&(!Number.isInteger(weeks)||weeks<20||weeks>36))throw new Error('Indica semanas completas entre 20 y 36, o déjalas sin indicar.');
    return {name:clean,birthDate,gender,...(birth?{bornPreterm:birth.bornPreterm,gestationalWeeks:birth.bornPreterm?weeks:undefined}:{})};
}
