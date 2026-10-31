# Revisión de contenido y uso responsable · 31 de octubre de 2026

Alcance: revisión funcional y editorial de la versión española, única habilitada. No es una certificación clínica, una medición acústica ni un dictamen jurídico. No se ha generado ni sincronizado una APK en esta revisión.

## Cambios de comportamiento

- Aviso informativo obligatorio antes del primer uso de esta revisión. La casilla confirma lectura, sin aceptación de una renuncia a derechos. La reproducción requiere un toque posterior deliberado.
- Aviso versionado `2026-10-31.1`. Si cambia sustancialmente el contenido, actualizar la revisión en TypeScript y Java y volver a solicitar lectura.
- El audio permanece bloqueado si no se puede leer, guardar o comprobar la confirmación. El botón permite reintentar el guardado.
- Se comprueban la interfaz, el motor web, la entrada nativa, el regreso del permiso de notificaciones y la reanudación desde notificación o controles multimedia. Una sesión anterior sin la confirmación actual se pausa al detectarla.
- En Android la confirmación se conserva en `getNoBackupFilesDir()`: no viaja en copias del sistema o transferencias de dispositivo. En la vista web se conserva con Preferences. El respaldo familiar tampoco permite exportar o importar esta confirmación.
- Inicio sin preferencias anteriores: volumen de aplicación del 20 % y temporizador de 15 minutos. **Son ajustes de interfaz, no límites acústicos ni valores certificados como seguros.** Las preferencias existentes se conservan.
- Aviso breve junto al volumen y lectura completa desde el reproductor y Ajustes.

## Revisión de contenidos

| Superficie | Hallazgo y corrección |
| --- | --- |
| Reproductor, Ajustes y avisos | Se eliminan distancias contradictorias y el umbral universal de 50–60 dB. Nanapp no mide el nivel que recibe el bebé. Se explican los dos volúmenes, la colocación lejos de la cabeza, los cables fuera de alcance, la ausencia de auriculares y el uso limitado y supervisado. |
| Explicación de sonidos y llanto | Se retiran las afirmaciones sobre reproducir 90 dB del útero, activar automáticamente el sueño, tratar cólicos con ruido fuerte o identificar que cierto llanto no es dolor. El sonido es opcional y puede ayudar a algunos bebés a relajarse, sin garantías. |
| Academia: nueve guías | Se reemplazan las instrucciones antiguas por contenido general con fuentes oficiales, sin pautas automáticas, diagnósticos, dosis, protocolos caseros ni promesas de desarrollo. Las guías conservan sus rutas. |
| Emergencias | Se retiran las maniobras resumidas de RCP/desobstrucción que no contaban con revisión profesional. Se prioriza contactar con emergencias, seguir sus indicaciones y realizar formación práctica. El 112 se contextualiza para España y la UE. |
| Sueño y cabeza | Se mantiene el registro como observación. Dormir boca arriba y sobre superficie firme, plana y nivelada; no recomendar inclinar colchón ni alternar lados para dormir. |
| Alimentación, biberón, pecho y extracción | Los datos son anotaciones, sin declarar un volumen óptimo ni deducir suficiencia de alimentación. El registro de alimentos no confirma ni descarta alergias. |
| Medicación, vacunas y agenda | Se conservan las pautas que escribe la persona usuaria, sin calcular dosis ni recomendar tratamientos o calendarios vacunales. Una alerta no equivale a administración ni vigilancia sanitaria. |
| Crecimiento, hitos, palabras, dientes y recuerdos | Se mantienen registros y gráficas como información personal, sin diagnóstico ni certificación de desarrollo normal. Se aclara el alcance de hitos junto a su uso. |
| Pañal, rutinas y avisos | Registro personal; se retira además la leyenda que interpretaba colores de las heces como normalidad, bilis o sangre. No se infiere hidratación o enfermedad a partir de un recuento ni se impone alimentación o descanso según una regla de la app. |
| Bienestar de la persona adulta | Se retiran normalizaciones tajantes, obligación de esperar días para pedir ayuda y promesas de que descansar o una técnica resuelvan el problema. Se permite pedir apoyo sin esperar un umbral. Se retira también la calificación automática de “bien descansada” a partir de seis horas y se aclara que el objetivo de agua es una preferencia personal. |
| Disruptores endocrinos | Se conserva información general y fuentes ECHA/EFSA. No se recupera el escáner ni se califica un producto como seguro o peligroso por su lista de ingredientes. |
| Catálogo español | Se apartan 24 sugerencias que requieren revisión de adecuación, entre ellas flotador de cuello, almohada para plagiocefalia, dispositivos de estimulación rectal, suplementos y propuestas asociadas a promesas de seguridad o salud. No se afirma que todos esos artículos estén prohibidos: se retiran de la recomendación de Nanapp por falta de evaluación suficiente. Se listan en `productos-pendientes-de-revision.json`. |
| Catálogo restante | 120 ideas para comparar, sin supuestas certificaciones, prestaciones médicas, promesas de ausencia de asfixia, edades no verificadas ni sustitución de supervisión. No se presentan como ranking sanitario. Se aclaran los enlaces de afiliado. Las fichas precisan contrastarse con el fabricante antes de recuperar detalles. Se corrigen identificadores de libros que se repetían. |
| Privacidad | Se retiran promesas de anonimato absoluto y de que los datos nunca salgan del dispositivo: existen exportación, archivos compartidos y copias del sistema según configuración. |

Se retira texto obsoleto de guías y vistas antiguas, también de las traducciones donde se compartían esas claves, para que no reaparezcan instrucciones antiguas accidentalmente. El resto de idiomas sigue deshabilitado y requeriría su propia revisión antes de habilitarse. Las vistas antiguas de información y sueño reutilizan el contenido revisado.

## Fuentes consultadas

- [AAP: exposición al ruido infantil](https://publications.aap.org/pediatrics/article/152/5/e2023063752/194468/Preventing-Excessive-Noise-Exposure-in-Infants): alejar la fuente, mantener el volumen bajo y limitar la duración; no confundir dB digitales con exposición acústica.
- [AAP: información para familias sobre ruido](https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx).
- [Nationwide Children’s: entorno auditivo](https://www.nationwidechildrens.org/family-resources-education/health-wellness-and-safety-resources/helping-hands/creating-a-purposeful-auditory-environment).
- [NICHD: entorno de sueño](https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment) y [postura para dormir](https://safetosleep.nichd.nih.gov/reduce-risk/back-sleeping).
- [NHS: llanto](https://www.nhs.uk/baby/caring-for-a-newborn/soothing-a-crying-baby/), [seguridad y porteo](https://www.nhs.uk/baby/first-aid-and-safety/safety/baby-and-toddler-safety/), [alimentación complementaria](https://www.nhs.uk/best-start-in-life/baby/weaning/).
- [NHS: salud mental posnatal](https://www.nhs.uk/mental-health/conditions/post-natal-depression/overview/), [recuperación tras el parto](https://www.nhs.uk/pregnancy/labour-and-birth/your-body/), [comunicación](https://www.nhs.uk/baby/babys-development/play-and-learning/help-your-baby-learn-to-talk/), [juego y movimiento](https://www.nhs.uk/baby/babys-development/play-and-learning/keep-baby-or-toddler-active/).
- [CDC: observación y evaluación del desarrollo](https://www.cdc.gov/act-early/about/developmental-monitoring-and-screening.html).
- [Comisión Europea: 112](https://digital-strategy.ec.europa.eu/en/policies/112) y [Resuscitation Council UK: guías 2025](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines).
- [BOE: RDL 1/2007, artículo 86](https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555#a86): un aviso no puede excluir responsabilidades legalmente exigibles ni derechos irrenunciables. El borrador limita la mención al uso indebido exclusivamente atribuible a él y preserva esos derechos. Requiere validación jurídica para el caso concreto.

Las fuentes no avalan Nanapp ni han revisado sus textos.

## Comprobaciones y límites

- 108 pruebas automatizadas pasan, junto con la comprobación de tipos.
- Pruebas automatizadas de confirmación ausente/antigua, fallos de lectura/escritura, comprobación del guardado, reintento, ausencia de reproducción automática y aislamiento del respaldo familiar.
- Pruebas de los caminos web y Android simulados, incluidas reanudaciones y sesiones anteriores. Comprobación estática de las entradas Java y coincidencia de versiones; **no es una prueba de ejecución en Android**.
- Comprobación visual del primer uso, permanencia tras recarga, aviso accesible después y nueve guías navegables con sus fuentes, en vista móvil de 390 × 844 y aviso en 390 × 520.
- Pendiente cuando se autorice compilar: comprobar en el Pixel el puente de confirmación, las notificaciones, el regreso desde segundo plano y el comportamiento tras instalar/actualizar. No se ha medido la presión acústica de ningún teléfono o altavoz.
- El texto no permite garantizar ausencia de daño. Antes de presentarlo como jurídicamente validado o clínicamente revisado, hacen falta las revisiones profesionales correspondientes.
