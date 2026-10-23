import type { AppointmentLog } from '../components/tools/types';
const escape=(text:string)=>text.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
function fold(line:string):string {
    const rows:string[]=[];let current='',bytes=0;
    for(const character of line){const length=new TextEncoder().encode(character).length;if(bytes+length>73){rows.push(current);current=' ';bytes=1;}current+=character;bytes+=length;}
    rows.push(current);return rows.join('\r\n');
}
export function appointmentCalendar(log:AppointmentLog,now=Date.now()):Uint8Array {
    const date=(timestamp:number)=>new Date(timestamp).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    return new TextEncoder().encode(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nanapp//Agenda//ES','BEGIN:VEVENT',`UID:${escape(log.id??String(log.timestamp))}@nanapp.local`,`DTSTAMP:${date(now)}`,`DTSTART:${date(log.timestamp)}`,`DTEND:${date(log.timestamp+3600000)}`,`SUMMARY:${escape(log.reason)}`,`LOCATION:${escape(log.location??'')}`,'DESCRIPTION:Cita guardada en Nanapp','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n');
}
