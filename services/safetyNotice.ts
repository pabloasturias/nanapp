import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { NativeAudio } from './nativeAudio';

// Align with Android's SafetyNotice.java. Never include in family backups.
export const SAFETY_NOTICE_KEY = 'nanapp_safety_notice_version';
export const SAFETY_NOTICE_VERSION = '2026-10-31.1';
let acknowledged = false;
let checked = false;
export const hasSafetyAcknowledgment = () => acknowledged;
export const hasCheckedSafetyNotice = () => checked;
export async function loadSafetyAcknowledgment(): Promise<boolean> {
    acknowledged = false;
    checked = false;
    try {
        if (Capacitor.getPlatform() === 'android') {
            const { acknowledged: saved } = await NativeAudio.getSafetyNotice();
            acknowledged = saved;
            return acknowledged;
        }
        const { value } = await Preferences.get({ key: SAFETY_NOTICE_KEY });
        acknowledged = value === SAFETY_NOTICE_VERSION;
    } catch { /* A failed read must leave playback locked. */ }
    finally { checked = true; }
    return acknowledged;
}
export async function acknowledgeSafetyNotice(): Promise<void> {
    acknowledged = false;
    if (Capacitor.getPlatform() === 'android') {
        await NativeAudio.acknowledgeSafetyNotice();
        const { acknowledged: saved } = await NativeAudio.getSafetyNotice();
        if (!saved) throw new Error('No se ha podido guardar la lectura del aviso.');
        acknowledged = true;
        checked = true;
        return;
    }
    await Preferences.set({ key: SAFETY_NOTICE_KEY, value: SAFETY_NOTICE_VERSION });
    const { value } = await Preferences.get({ key: SAFETY_NOTICE_KEY });
    if (value !== SAFETY_NOTICE_VERSION) throw new Error('No se ha podido guardar la lectura del aviso.');
    acknowledged = true;
    checked = true;
}
export const SAFETY_COPY = {
    purpose: 'Nanapp ofrece ruido blanco y otros sonidos que pueden ayudar a algunos bebés a relajarse. No garantiza que se calmen o duerman. Está pensada para acompañar momentos de calma, no para diagnosticar o tratar problemas de salud.',
    volume: 'Empieza con un volumen bajo, tanto en Nanapp como en el dispositivo, y mantenlo lo más bajo posible. El porcentaje del control no mide los decibelios que llegan al bebé ni garantiza un nivel seguro.',
    placement: 'Coloca el dispositivo lo más lejos posible del bebé y de su cabeza. Nunca junto al oído, dentro de la cuna ni a su alcance. Mantén también los cables fuera de su alcance y no uses auriculares con el bebé.',
    duration: 'Limita el tiempo de uso y utiliza el temporizador. No lo dejes sonando de forma continua. Si el bebé muestra malestar, detén el sonido y atiende sus necesidades; no subas el volumen para tapar el llanto.',
    supervision: 'La persona adulta responsable debe elegir y comprobar el volumen, la distancia y el tiempo de uso, y supervisar al bebé. La app no puede comprobar esas condiciones ni vigilar su salud.',
    medical: 'Los consejos, registros y gráficas son información general y recuerdos personales: no diagnostican, no indican tratamientos y no sustituyen a profesionales sanitarios. No retrases una consulta por lo que diga la app. Ante una emergencia, contacta con el servicio de emergencias de tu zona.',
    liability: 'Nanapp no se hace responsable de daños atribuibles exclusivamente a un uso indebido o contrario a estas indicaciones, en la medida permitida por la ley. Este aviso no excluye ni limita las responsabilidades legalmente exigibles ni los derechos irrenunciables de las personas consumidoras.',
    short: 'Volumen bajo · lejos del bebé · uso limitado y supervisado',
};
export const SOUND_SOURCES = [
    { title: 'AAP · Ruido y audición infantil (en inglés)', url: 'https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx' },
    { title: 'AAP · Recomendaciones sobre exposición al ruido (en inglés)', url: 'https://publications.aap.org/pediatrics/article/152/5/e2023063752/194468/Preventing-Excessive-Noise-Exposure-in-Infants' },
];
