import { ADDITIONAL_GUIDES } from './additionalCareGuides';
export interface CareGuideData {
    intro: string;
    sections: { title: string; text: string }[];
    sources: { title: string; url: string }[];
    emergency?: boolean;
}
const sleepSource = { title: 'NICHD · Entorno de sueño (en inglés)', url: 'https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment' };
const mentalSource = { title: 'NHS · Salud mental tras el nacimiento (en inglés)', url: 'https://www.nhs.uk/mental-health/conditions/post-natal-depression/overview/' };
const developmentSource = { title: 'CDC · Observación y evaluación del desarrollo (en inglés)', url: 'https://www.cdc.gov/act-early/about/developmental-monitoring-and-screening.html' };
const activitySource = { title: 'NHS · Movimiento y juego (en inglés)', url: 'https://www.nhs.uk/baby/babys-development/play-and-learning/keep-baby-or-toddler-active/' };
const talkSource = { title: 'NHS · Acompañar el lenguaje (en inglés)', url: 'https://www.nhs.uk/baby/babys-development/play-and-learning/help-your-baby-learn-to-talk/' };
export const CARE_GUIDES: Record<string, CareGuideData> = {
    ...ADDITIONAL_GUIDES,
    sleep: {
        intro: 'Acompañar su descanso no debería convertirse en un examen. Aquí encontrarás recordatorios generales; el sueño de cada bebé necesita contexto.',
        sections: [
            { title: 'El entorno importa', text: 'Para dormir, coloca al bebé boca arriba sobre una superficie firme, plana y nivelada, en un espacio de sueño adecuado. Evita almohadas, peluches, protectores acolchados y ropa de cama suelta. No eleves el colchón para tratar el reflujo.' },
            { title: 'El sonido es opcional', text: 'Si eliges usar sonidos, mantén el volumen bajo, el dispositivo lejos del bebé y limita el tiempo. No sustituyen atender el hambre, el dolor o el malestar y no garantizan el sueño.' },
            { title: 'Observar sin imponer horarios', text: 'El registro de sueño guarda lo que anotas. No calcula cuánto debe dormir tu bebé ni prescribe ventanas de vigilia. Puedes llevar tus observaciones y dudas a la consulta.' },
            { title: 'Cuando necesitas ayuda', text: 'Si te preocupa su descanso o parece encontrarse mal, consulta con un profesional. No atribuyas automáticamente el llanto a una regresión ni cambies una pauta médica por lo que leas en Nanapp.' },
        ], sources: [sleepSource],
    },
    mental: {
        intro: 'Tú también necesitas cuidados. Pedir ayuda no exige llegar al límite ni demostrar que lo estás pasando suficientemente mal.',
        sections: [
            { title: 'Haz sitio para el apoyo', text: 'Puedes pedir a alguien de confianza una ayuda concreta: preparar comida, acompañarte o relevarte en los cuidados. Acordad quién se queda a cargo del bebé antes de descansar.' },
            { title: 'Si el llanto te desborda', text: 'Si necesitas apartarte unos minutos, deja al bebé en su cuna, en un entorno de sueño adecuado, y pide ayuda. Nunca lo sacudas. Si parece enfermo o te preocupa su llanto, busca atención sanitaria.' },
            { title: 'No tienes que esperar', text: 'Si la tristeza, la ansiedad o la dificultad para afrontar el día te preocupan, habla con tu matrona o profesional de salud. No es necesario esperar un número de días para pedir apoyo.' },
            { title: 'El diario no evalúa tu salud', text: 'Tus anotaciones de ánimo son un espacio personal. No diagnostican ni descartan un problema. Si hay un riesgo inmediato para ti o el bebé, solicita ayuda de emergencia y no te quedes a solas con la situación.' },
            { title: 'Confusión o percepciones extrañas', text: 'La confusión marcada, oír o ver cosas que otras personas no perciben o cambios bruscos de comportamiento tras el parto necesitan valoración sanitaria urgente, sin esperar al siguiente registro. Si hay peligro inmediato, contacta con emergencias y pide a alguien de confianza que te acompañe y cuide al bebé.' },
        ], sources: [mentalSource, {title:'NHS · Psicosis posparto',url:'https://www.nhs.uk/mental-health/conditions/post-partum-psychosis/'}, { title: 'NHS · Cuando el llanto resulta difícil (en inglés)', url: 'https://www.nhs.uk/baby/caring-for-a-newborn/soothing-a-crying-baby/' }],
    },
    safety: {
        emergency: true,
        intro: 'En una emergencia, deja de consultar la app y contacta con emergencias. Nanapp no evalúa al bebé ni sustituye la atención inmediata o la formación práctica.',
        sections: [
            { title: 'Pide ayuda inmediata', text: 'Si el bebé no responde, no respira con normalidad o sospechas un atragantamiento grave, llama al servicio de emergencias y sigue sus indicaciones. En España y la Unión Europea puedes llamar al 112; fuera de la UE, utiliza el número local.' },
            { title: 'Prepararse con formación', text: 'Las maniobras de reanimación y desobstrucción requieren aprender la técnica adecuada para la edad y situación. Busca un curso práctico de primeros auxilios pediátricos impartido por profesionales.' },
            { title: 'Preparar información útil', text: 'Puedes tener a mano tu dirección, los contactos de quienes cuidan al bebé y las instrucciones de su equipo sanitario. Los registros de Nanapp pueden ayudar a recordar fechas, pero pueden estar incompletos.' },
        ], sources: [
            { title: 'Comisión Europea · Número de emergencias 112', url: 'https://digital-strategy.ec.europa.eu/en/policies/112' },
            { title: 'Resuscitation Council UK · Guías de reanimación 2025 (en inglés)', url: 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines' },
        ],
    },
    babywear: {
        intro: 'El porteo requiere un sistema adecuado y una colocación correcta. Una guía breve no puede comprobar cómo queda colocado tu bebé.',
        sections: [
            { title: 'Antes de utilizarlo', text: 'Lee las instrucciones del modelo, sus límites de uso y las advertencias del fabricante. Si tienes dudas sobre el ajuste o sobre las necesidades de tu bebé, pide ayuda profesional antes de usarlo.' },
            { title: 'Su respiración, siempre visible', text: 'Mantén su cara a la vista y libre de tela, la barbilla separada del pecho y la espalda sostenida en posición erguida. Debe quedar cerca, suficientemente ajustado y a una altura que te permita besar su cabeza. Comprueba la postura durante el uso.' },
            { title: 'Las tomas, fuera del portabebés', text: 'Saca al bebé del portabebés para alimentarlo. No confíes en la sensación de cercanía como prueba de que respira bien.' },
            { title: 'Sin promesas de calma', text: 'Portear no garantiza que deje de llorar. Si observas malestar, interrumpe el uso, atiende al bebé y solicita ayuda sanitaria si te preocupa.' },
        ], sources: [{ title: 'NHS · Seguridad y porteo, recomendaciones TICKS (en inglés)', url: 'https://www.nhs.uk/baby/first-aid-and-safety/safety/baby-and-toddler-safety/' }],
    },
    blw: {
        intro: 'Los primeros alimentos son un aprendizaje acompañado. Esta página orienta sobre dónde informarte; no es un plan de alimentación ni una pauta individual de BLW.',
        sections: [
            { title: 'Decidir cuándo empezar', text: 'La alimentación complementaria suele iniciarse alrededor de los seis meses, junto con la leche habitual. Consulta con el equipo que sigue a tu bebé para valorar su preparación, especialmente si nació antes de tiempo o tiene necesidades médicas.' },
            { title: 'Preparar y acompañar', text: 'La forma, el tamaño y la textura de la comida importan. Permanece con el bebé mientras come, sentado de forma adecuada, y aprende preparación segura y primeros auxilios pediátricos. No le ofrezcas frutos secos enteros ni otros alimentos duros con riesgo de atragantamiento.' },
            { title: 'Registrar no es comprobar tolerancia', text: 'La lista de alimentos guarda lo que observas; una marca de “sin reacción” no descarta una alergia. No hagas pruebas de provocación ni reintroducciones por indicación de la app.' },
            { title: 'Dudas, alergias o dificultad', text: 'Pide orientación sanitaria para alergias, dificultades al comer o dietas especiales. Ante una reacción preocupante, busca atención; una anotación o un consejo general no debe retrasarla.' },
            { title: 'Sin una única forma de aprender', text: 'Se pueden ofrecer texturas y formas adecuadas de alimentación con acompañamiento, sin que BLW sea obligatorio. Nunca des miel antes de los 12 meses. Ajusta los alimentos para reducir el riesgo de atragantamiento; no ofrezcas frutos secos enteros, alimentos duros o piezas redondas sin preparación adecuada.' },
        ], sources: [{title:'CDC · Alimentos y bebidas que evitar',url:'https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html'}, { title: 'NHS · Alimentación complementaria (en inglés)', url: 'https://www.nhs.uk/best-start-in-life/baby/weaning/' }, { title: 'NHS · Prevención de atragantamientos (en inglés)', url: 'https://www.nhs.uk/baby/first-aid-and-safety/safety/baby-and-toddler-safety/' }],
    },
    signing: {
        intro: 'Una mirada, un gesto y una palabra pueden formar parte de vuestros momentos juntos. No hace falta convertir la comunicación en entrenamiento.',
        sections: [
            { title: 'Hablar, escuchar, esperar', text: 'Habla de lo que estáis haciendo, comparte cuentos y canciones y deja espacio para que responda con sonidos o gestos. La conversación cotidiana puede ser sencilla y sin pantallas.' },
            { title: 'Gestos sin exigencias', text: 'Si acompañas tus palabras con gestos, hazlo como un juego compartido, sin forzar sus manos ni exigir una respuesta. Los gestos familiares no equivalen a aprender una lengua de signos.' },
            { title: 'Sin resultados prometidos', text: 'Nanapp no asegura que usar gestos adelante el habla o evite rabietas. No utilices esta actividad para sustituir una evaluación de audición, lenguaje o desarrollo.' },
            { title: 'Un recuerdo de vuestra forma de hablar', text: 'Puedes anotar en Primeras palabras cómo nombraba algo y el día que lo escuchaste. Si tienes dudas sobre cómo se comunica, coméntalas con su profesional sanitario.' },
        ], sources: [talkSource, developmentSource],
    },
    development: {
        intro: 'Los hitos cuentan una historia; no son una competición. Registrar un momento no equivale a evaluar el desarrollo.',
        sections: [
            { title: 'Observa y comparte tus dudas', text: 'Si te preocupa una habilidad, una pérdida de habilidades o cómo responde tu bebé, habla con su profesional sanitario. No esperes a completar una lista de Nanapp para consultar.' },
            { title: 'Las edades no son un examen', text: 'Los hitos de la app organizan recuerdos y no constituyen una prueba de cribado validada. Completar o dejar vacía una tarjeta no confirma ni descarta un problema.' },
            { title: 'Si nació antes de término', text: 'Su profesional puede utilizar una edad ajustada para interpretar el desarrollo, habitualmente durante los primeros dos años. No significa restar semanas automáticamente a cualquier gráfica de crecimiento. Comenta sus avances y dudas en sus revisiones.' },
            { title: 'Juego acompañado', text: 'Ofrece ratitos de juego y movimiento adecuados a su etapa, bajo supervisión. El tiempo boca abajo es para cuando está despierto y acompañado; para dormir, colócalo boca arriba.' },
            { title: 'Guarda lo que os emociona', text: 'Una sonrisa, un intento o un gesto merecen sitio aunque no aparezcan en ninguna lista. Usa Su historia para escribir el contexto y llevar tus preguntas a la siguiente revisión.' },
        ], sources: [developmentSource, activitySource, sleepSource,{title:'AAP · Desarrollo en bebés nacidos antes de término',url:'https://www.healthychildren.org/english/ages-stages/baby/preemie/pages/preemie-milestones.aspx'}],
    },
    postpartum: {
        intro: 'La recuperación no tiene que parecerse a la de nadie. Las indicaciones de tu equipo sanitario tienen prioridad sobre cualquier texto general.',
        sections: [
            { title: 'Una recuperación acompañada', text: 'Comenta con tu matrona o profesional de salud el dolor, las molestias o los cambios que te preocupen. No los des por inevitables ni retrases una consulta porque una app los llame normales.' },
            { title: 'Tus pautas, contigo', text: 'Sigue las indicaciones individuales sobre actividad, heridas, medicación y revisiones. Esta guía no prescribe ejercicios ni tiempos de recuperación. Antes de tomar medicamentos por tu cuenta, consulta con un profesional.' },
            { title: 'También lo emocional', text: 'Pide apoyo si te encuentras triste, ansiosa o desbordada. No tienes que esperar a que pasen dos semanas ni a sentirte peor para hablar con alguien de tu equipo sanitario.' },
            {title:'Cuándo buscar atención urgente',text:'Busca valoración urgente ante sangrado muy abundante, dificultad para respirar, dolor en el pecho, desmayo o confusión marcada. Si hay peligro inmediato, contacta con emergencias. No esperes a una revisión ni a completar el diario.'},
            { title: 'Una pregunta puede esperar escrita', text: 'Anota tus dudas para la revisión en Notas del pediatra o en tu diario. Si algo requiere atención urgente, solicita ayuda directamente: Nanapp no vigila ni valora síntomas.' },
        ], sources: [{title:'CDC · Signos de alarma maternos',url:'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'}, { title: 'NHS · Recuperación tras el parto (en inglés)', url: 'https://www.nhs.uk/pregnancy/labour-and-birth/your-body/' }, mentalSource],
    },
    walking: {
        intro: 'Sus primeros pasos merecen un recuerdo, no una fecha límite. La app no valora la marcha ni recomienda tratamientos.',
        sections: [
            { title: 'Espacio para explorar', text: 'Prepara un espacio despejado para el juego y el movimiento, y acompaña a tu bebé. Revisa los objetos pequeños, las zonas de caída y el mobiliario que pueda alcanzar.' },
            { title: 'Sin forzar etapas', text: 'El juego en el suelo ofrece oportunidades de movimiento. No uses dispositivos ni ejercicios para obligarle a ponerse de pie o para “adelantar” la marcha por una recomendación de Nanapp.' },
            { title: 'Si algo te preocupa', text: 'Consulta con su profesional sanitario si te inquieta cómo se mueve o si pierde una habilidad. Un recuerdo registrado o una edad orientativa no descartan dificultades.' },
            { title: 'El día que llegó hasta ti', text: 'Puedes guardar la fecha, dónde estabais y quién vio ese primer intento. Anota también los pequeños avances: forman parte de su historia aunque aún no camine sin apoyo.' },
        ], sources: [activitySource, developmentSource],
    },
};
