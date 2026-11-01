# Nanapp: revisión documental de seguridad pediátrica y propuesta de mejoras

Fecha: 1 de noviembre de 2026. Código revisado: `c3a1a6c`, rama `codex/android-local`.

Esta es una revisión asistida por IA del código y contenido, contrastada con fuentes pediátricas y sanitarias. No ha intervenido un pediatra colegiado y no constituye una validación clínica, una certificación de seguridad ni una opinión jurídica. Las prioridades siguientes son una valoración de producto basada en riesgos de interpretación y errores de uso. No se ha modificado la aplicación ni se ha compilado Android.

## Resultado

El enfoque de Nanapp —sonidos opcionales para acompañar la calma, registros personales y recuerdos— puede conservarse. Las advertencias actuales ya evitan varias promesas incorrectas. Las mejoras de mayor valor están en el comportamiento y en el contexto de cada herramienta, además de en los textos generales.

La revisión no permite afirmar que todos los consejos sean inocuos en cualquier situación. Tampoco permite demostrar la seguridad acústica del teléfono: no se han medido decibelios, distancia al bebé ni exposición real. Se han revisado las 20 herramientas configuradas, los nueve bloques de Academia, los avisos de sonido y las superficies de recuerdos, estadísticas y productos.

## Lo que conviene conservar

- `services/safetyNotice.ts`: no promete sueño ni calma; aclara que el porcentaje no mide decibelios; recomienda volumen bajo, distancia, tiempo limitado y supervisión; desaconseja auriculares, móvil en la cuna y subir el volumen para cubrir el llanto. Coincide en orientación con [AAP: ruido y audición](https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx).
- `services/careGuides.ts`: sueño boca arriba, superficie firme/plana/nivelada y sin objetos blandos; no elevar el colchón por reflujo. [NICHD: entorno de sueño](https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment).
- Medicación: no hay calculadora de dosis ni tratamientos preasignados. Las configuraciones se separan por bebé en `services/treatments.ts`.
- Crecimiento: referencias OMS identificadas, ausencia de extrapolación fuera de tabla y ausencia de diagnóstico automático. No se muestran curvas por sexo cuando el perfil no aporta una referencia.
- Alimentación y desarrollo: los registros no confirman alergias ni evalúan clínicamente hitos. No hay objetivos automáticos de tomas, ventanas obligatorias de vigilia ni puntuación de desarrollo.
- Disruptores endocrinos: el escáner se ha retirado; la información actual distingue actividad hormonal, efectos y exposición, con enlaces EFSA/ECHA.
- Recuerdo PDF: el título visible ya dice «La nana más escuchada». No atribuir a ese dato que el sonido produzca más sueño.

## Correcciones y mejoras prioritarias

### 1. Medicación: evitar interpretar el registro como una pauta

**Prioridad alta. Evidencia:** `components/tools/MedsWidget.tsx:35` busca la última anotación por nombre y suma la frecuencia para mostrar una cuenta hasta otra toma. El nombre también vincula tratamientos e historial; es posible crear tratamientos con nombres iguales. La dosis es texto libre y puede quedar vacía. El aviso de que no calcula dosis aparece dentro del panel de configuración.

**Riesgo inferido:** confundir presentaciones/concentraciones con igual nombre, interpretar la cuenta como autorización de otra dosis o pasar por alto que un tratamiento terminó. No se ha reproducido un daño ni se afirma que el código prescriba actualmente una dosis.

**Propuesta:** conservar un diario manual; mostrar siempre «según la pauta de tu profesional»; identificar cada tratamiento con su ID y conservar el nombre/dosis tal como se anotaron en cada toma. Permitir anotar presentación, concentraqción, unidad y fecha de fin o pausa, sin rellenarlas ni convertirlas automáticamente. Si falta información, indicarlo sin inventarla. Sustituir la cuenta de próxima dosis por la última toma, o hacer que cualquier horario sea una transcripción explícita de la pauta, sin reajustarlo automáticamente por retrasos. Avisar de posibles registros repetidos sin decidir si una dosis puede administrarse. Mantener posibilidad de corregir una anotación real.

**Comprobación:** dos tratamientos con el mismo nombre no comparten historial; cambiar de bebé no arrastra tratamiento/dosis; registrar dos veces o una hora pasada no genera una recomendación; un tratamiento pausado no ofrece horario. Para líquidos, distinguir mL de mg, sin convertirlos sin una concentración y pauta verificadas. [AAP: prevención de errores de medicación en casa](https://www.healthychildren.org/English/news/Pages/ways-to-prevent-home-medication-errors.aspx).

### 2. Biberón: contexto por edad y tipo de bebida

**Prioridad alta. Evidencia:** `components/tools/BottleWidget.tsx:11` ofrece fórmula, leche materna, mezcla, leche de vaca y agua para cualquier perfil, sin explicación contextual junto a la elección.

**Propuesta:** mantener la capacidad de registrar lo que ocurrió, pero añadir una nota cuando se seleccione leche de vaca como bebida antes de los 12 meses. Para agua antes de alrededor de seis meses, explicar que no es una bebida rutinaria que sustituya la leche y remitir al profesional si existen circunstancias particulares. No bloquear una anotación ni convertir el agua usada para preparar fórmula en una toma de agua. Aclarar qué significa «mezcla»; no sugerir que se añada el polvo de fórmula directamente a la leche materna. Una guía de preparación debe distinguir fórmula en polvo de fórmula lista para tomar.

**Comprobación:** las notas se basan en la edad en la fecha del registro, no solo en la edad actual; un bebé sin fecha válida recibe información general; el historial se conserva. No imponer una cantidad diaria de leche a partir de una suma incompleta. [CDC: alimentos y bebidas que evitar o limitar](https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html), [NHS: bebidas por etapa](https://www.nhs.uk/baby/weaning-and-feeding/drinks-and-cups-for-babies-and-young-children/).

### 3. Pañales: pasar del aviso genérico a indicaciones de consulta claras

**Prioridad alta. Evidencia:** `components/tools/DiaperWidget.tsx` permite blanco, rojo y negro; junto al selector solo hay un aviso general sobre que el color no diagnostica.

**Propuesta:** ofrecer información breve y visible al anotar heces blancas/muy pálidas, sangre aparente o negras fuera del contexto inicial de meconio. Recomendar valoración profesional con una urgencia redactada y validada clínicamente, y pedir atención inmediata si el bebé se encuentra mal. Explicar que tonos verdes pueden aparecer sin ser una alarma por sí mismos. No analizar fotografías ni identificar enfermedades por un selector de color. Los recuentos deben seguir llamándose anotaciones, sin concluir que está bien hidratado.

**Comprobación:** el aviso aparece antes de guardar, no impide registrar ni exige esperar una repetición; no se aplica la interpretación del meconio a cualquier edad; el verde no se marca automáticamente como peligroso. [AAP: colores de las heces](https://www.healthychildren.org/English/ages-stages/baby/Pages/The-Many-Colors-of-Poop.aspx).

### 4. Audio: hacer coherentes los controles con el uso limitado

**Prioridad alta. Evidencia:** aunque el aviso y el inicio por defecto favorecen uso limitado, `components/Controls.tsx` permite «Sin límite» y `services/hooks/useTimer.ts` admite ajustes hasta 720 minutos. `services/volumeCurve.ts` abre el tramo alto a los archivos amplificados 8 dB; eso no equivale a una medición del nivel que recibe el bebé. Existen rampas de volumen y gestión de desconexión de audio en Android, que conviene conservar.

**Propuesta:** mantener el temporizador breve por defecto; sacar las sesiones largas y sin límite de la acción más fácil y explicar la decisión al elegirlas. Revisar la restauración automática de volúmenes elevados o combinaciones guardadas, ofrecer inicio bajo y un aviso contextual al subir mucho el control. No utilizar colores o porcentajes como certificado de volumen seguro. Comprobar acústicamente cada sonido y los cambios entre sonidos en dispositivos reales, incluyendo conexión/desconexión Bluetooth y altavoces externos. Registrar nivel eléctrico o digital ayuda a comparar archivos, pero no demuestra seguridad acústica.

**Comprobación:** no hay salto inesperado entre sonidos/rutas, el temporizador se cumple bloqueado y en segundo plano, no se recupera una salida alta sin una decisión clara del adulto. La elección de un intervalo de aviso o duración máxima es una medida de diseño, no un umbral pediátrico demostrado. No presentar «15 minutos» o «20 %» como universalmente seguros. [AAP: distancia y uso breve de máquinas de sonido](https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx).

### 5. Crecimiento: prematuridad, unidades y contexto de las curvas

**Prioridad alta. Evidencia:** `services/babyProfiles.ts` no guarda edad gestacional. `components/tools/visualizations/GrowthChart.tsx` usa edad cronológica. `services/data/whoGrowthData.ts` interpola tablas mensuales; no calcula un percentil clínico individual con parámetros LMS. `services/growthEntry.ts` valida números positivos, pero no avisa de posibles errores de unidad o transcripción.

**Propuesta:** añadir opcionalmente si nació antes de término y las semanas de gestación, conservadas solo en local. Mientras no exista un tratamiento de curvas de prematuridad validado, mostrar medidas sin compararlas automáticamente con curvas de término para esos perfiles. La edad corregida puede ayudar a explicar desarrollo, pero no debe aplicarse sin más a cualquier curva de crecimiento. Hacer visible «edad cronológica» y «referencias aproximadas» donde corresponda. Distinguir longitud tumbado de talla de pie; mantener el límite de la tabla de longitud actual. Añadir confirmación de valores que parezcan un cambio de unidad o un error, sin etiquetar una medida como patológica ni descartar valores reales.

**Comprobación:** el sistema no muestra falsa normalidad ni alarmas automáticas; no transforma gramos en kg sin que la persona lo elija; exportaciones conservan fecha, unidad, referencia y carácter de anotación. No afirmar que el percentil 50 sea un objetivo. Las tablas completas no se han vuelto a cotejar celda por celda en esta revisión. [OMS: peso por edad](https://www.who.int/tools/child-growth-standards/standards/weight-for-age), [AAP: edad ajustada y desarrollo en prematuros](https://www.healthychildren.org/english/ages-stages/baby/preemie/pages/preemie-milestones.aspx).

### 6. Alimentos y alergias: información útil al registrar una reacción

**Prioridad alta. Evidencia:** `components/tools/SolidsWidget.tsx` ya aclara que no confirma alergias, pero guarda solo fecha de calendario y un texto libre. La guía BLW menciona consulta y atragantamiento de forma general.

**Propuesta:** permitir hora de ingesta y de aparición de lo observado, preparación/textura y qué ocurrió, todo opcional y sin diagnóstico automático. Añadir información breve sobre pedir ayuda inmediata ante dificultad respiratoria, hinchazón de lengua/garganta, desmayo o marcada falta de respuesta. No sugerir repetir una exposición para comprobarla. Ampliar la guía con señales de preparación, acompañamiento sentado, alimentos con riesgo de atragantamiento, ausencia de miel antes de 12 meses y consulta ante necesidades especiales. No favorecer BLW frente a otras formas adecuadas de alimentación.

**Comprobación:** un registro «lo aceptó» nunca se convierte en «alergia descartada»; un aviso no retrasa la atención mediante un formulario; ninguna lista de alimentos recomienda una provocación o reintroducción. [NHS: anafilaxia](https://www.nhs.uk/conditions/anaphylaxis/), [CDC: alimentos que evitar o limitar](https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html).

### 7. Vacunas: registrar dosis, no dar por completada una vacuna

**Prioridad media. Evidencia:** `components/tools/VaccinesWidget.tsx:70` considera que un nombre ya anotado está hecho y oculta su acceso rápido. El formulario sigue permitiendo escribirlo manualmente: no es una imposibilidad de registrar otra dosis, pero puede confundir.

**Propuesta:** conservar el acceso al mismo nombre para nuevas dosis; cambiar «vacunas anotadas» por «administraciones anotadas» cuando sea lo que se cuenta. Permitir lote, centro o número de dosis opcionales si aparecen en la cartilla. No calcular cobertura, retrasos o protección a partir de la lista. Enlazar el calendario oficial aplicable con fecha y territorio si en el futuro se añade esa orientación; no mantener una pauta fija de memoria.

**Comprobación:** dos administraciones del mismo nombre se ven separadas; no aparece «completa» por tener una sola anotación; no se presentan recomendaciones nuevas de vacunación en esta revisión.

### 8. Sueño, postura e hitos: acceso al consejo en el lugar de uso

**Prioridad media. Evidencia:** Academia ya incluye sueño seguro y que la pérdida de habilidades merece consulta. La pantalla de sueño funciona como cronómetro manual; los hitos mezclan capacidades y recuerdos familiares en `services/milestoneCatalog.ts`.

**Propuesta:** enlazar desde Sueño un recordatorio corto sobre sueño boca arriba, superficie adecuada y sin objetos blandos, y aclarar que el cronómetro no detecta sueño ni respiración. En Posición de cabeza añadir orientación para consultar si existe preferencia persistente por un lado, dificultad para girar o deformidad que preocupa, sin pautar ejercicios ni recomendar cojines/posicionadores. Separar «sus primeras veces» de información de desarrollo; trasladar pendientes, viajes y objeto de apego a recuerdos, sin borrar nada. Un recuerdo de objeto de apego no debe sugerir colocarlo en la cuna. Facilitar anotar una preocupación y consultar sin esperar a una edad límite.

**Comprobación:** no hay ejercicios correctores, presión para conseguir hitos ni porcentaje de desarrollo completado; se conservan registros antiguos. [NICHD: sueño seguro](https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment), [CDC: observación y cribado del desarrollo](https://www.cdc.gov/act-early/about/developmental-monitoring-and-screening.html).

### 9. Salud de la madre: apoyo sin objetivos impuestos

**Prioridad media. Evidencia:** `components/tools/MamaWidget.tsx:49` y `:72` usan 2500 mL si no hay preferencia, aunque explican que no es una pauta médica. El diario de ánimo no diagnostica y ya anima a pedir ayuda pronto.

**Propuesta:** ofrecer el registro de agua sin objetivo inicial; establecer uno solo si la persona lo desea o lo tiene indicado. Evitar mensajes que relacionen automáticamente beber más con más producción de leche. Mantener acceso a apoyo desde Ánimo y ampliar la guía posparto con síntomas que requieren atención urgente, incluyendo confusión marcada o alucinaciones. No usar solo frases tranquilizadoras para situaciones de riesgo ni inferir un diagnóstico de una selección de ánimo.

**Comprobación:** el objetivo no nace de una recomendación implícita; la ayuda es accesible sin esperar varios días ni completar un cuestionario. El contenido de urgencias posparto necesita revisión profesional; no se añade una escala diagnóstica. [NHS: psicosis posparto](https://www.nhs.uk/mental-health/conditions/post-partum-psychosis/).

### 10. Academia: guías breves más útiles y señales para pedir ayuda

**Prioridad media; el contenido de urgencia debe validarse antes de incorporarlo.** Las nueve guías están documentadas y son prudentes, pero algunas quedan en consejos muy generales.

**Propuesta:** fichas con «qué puedes observar», «qué evitar», «cuándo pedir ayuda» y fuentes. Añadir módulos breves de fiebre, preparación segura de fórmula, conservación de leche extraída, salud oral desde el primer diente y cuidado del cuidador. En fiebre, no atribuirla a la dentición; explicar que en menores de tres meses requiere valoración sin demorarse, y contextualizar método de medición. No incorporar una calculadora de antitérmicos ni un semáforo que descarte enfermedad. Las cifras y pautas de las nuevas fichas deben revisarse para el país y el contexto de uso; no copiar sin adaptar instrucciones de servicios sanitarios distintos.

**Comprobación:** la fiebre no se trata como un recuerdo inocuo del diente; un texto sobre primeros auxilios no sustituye formación ni contacto con emergencias. Cada ficha identifica fuente, revisión editorial y si ha tenido o no validación por un profesional. [AEPap: fiebre en bebés](https://www.familiaysalud.es/salud-y-escuela/educacion-infantil-0/los-problemas-de-salud/que-hago-si-hay-una-urgencia/como-actu-0), [MedlinePlus: dentición](https://medlineplus.gov/spanish/ency/article/002045.htm), [NHS: preparación de fórmula](https://www.nhs.uk/baby/breastfeeding-and-bottle-feeding/bottle-feeding/making-up-baby-formula/), [CDC: conservación de leche extraída](https://www.cdc.gov/breastfeeding/breast-milk-preparation-and-storage/handling-breastmilk.html).

## Repaso de las 20 herramientas

| Herramienta | Valoración y siguiente mejora |
| --- | --- |
| Su historia mes a mes | Conservar su función de recuerdo. Identificar origen familiar de medidas y hechos; no inferir bienestar de un mes vacío. |
| Lactancia | Mantener registro libre por lado y cronómetro opcional. Aclarar que minutos o frecuencia anotada no miden leche transferida ni suficiencia de la toma. Añadir acceso a ayuda si hay dolor o dudas. |
| Biberón | Prioridad alta por contexto de agua/leche de vaca y claridad de «mezcla». Distinguir cantidad ofrecida y tomada si se amplía; no cambiar silenciosamente el significado histórico. |
| Medicación | Prioridad alta por asociación por nombre y cuenta de siguiente toma. Conservar anotación de pauta profesional sin calculadora. |
| Agenda médica | Buena función organizativa. Añadir preguntas para la consulta y resumen elegible; no convertir exportar una cita en garantía de aviso o asistencia. |
| Crecimiento | Prioridad alta por prematuridad, errores de unidad y límites de referencias. No valorar salud solo con peso por edad. |
| Sueño | Registro manual, sin ventanas impuestas. Recordatorio contextual de sueño seguro y claridad de que no es monitor. |
| Extracción de leche | Rotular volumen extraído anotado, sin convertirlo en producción total ni comparar madres. Añadir guía breve de conservación e higiene con contexto. |
| Vacunas | Repetir nombre para nuevas administraciones; no sugerir que la pauta está completa. |
| Dentición | Mantener mapa como recuerdo sin predicción por edad. Añadir higiene oral y que fiebre/diarrea no se atribuyen a la salida de dientes. |
| Hitos | Separar recuerdos y habilidades. Sin notas de aprobado, carreras por edad ni diagnóstico; facilitar consultar dudas o pérdida de habilidades. |
| Notas para el pediatra | Diferenciar observación familiar e indicación transcrita; fecha de consulta y fuente opcionales. Una transcripción no es una receta verificada. |
| Primeras palabras | Conservar como memoria, sin puntuación de lenguaje. Enlazar guía de comunicación y consulta ante dudas. |
| Posición de la cabeza | Buena corrección hacia observación. Consultar preferencias persistentes; sin sugerir dormir de lado ni tratar con posicionadores. |
| Alimentos | Prioridad alta para hora/detalles de reacción y acceso a ayuda; no diagnosticar tolerancia. |
| Pañales | Prioridad alta para información contextual en blanco/rojo/negro, sin interpretar fotos ni sumar pañales como garantía de hidratación. |
| Mamá | Quitar objetivo de agua implícito; apoyo emocional accesible, sin diagnósticos por estado de ánimo. |
| Rutinas | Conservar horas orientativas elegidas por la familia. No proponer espaciar tomas, limitar atención o imponer horarios de sueño. |
| Disruptores endocrinos | Conservar información y fuentes; sin escáner, sello «sin tóxicos», puntuaciones de ingredientes o recomendaciones «detox». No deducir riesgo individual de una lista. |
| Mis avisos | Explicar que son recordatorios personales sujetos a Android y no un sistema fiable de administración médica. No prometer puntualidad ni recuperación de una dosis si el aviso falla. |

## Repaso de las nueve guías actuales

| Guía | Mantener | Mejorar |
| --- | --- | --- |
| Sueño | Boca arriba, superficie adecuada, ruido opcional y sin horarios prescritos. | Acceso directo desde Sueño; reforzar superficies/objetos y no usar sonido como tratamiento. |
| Salud mental | Pedir ayuda pronto, relevo y nunca sacudir. | Señales claras de atención urgente y apoyo al cuidador sin minimizar síntomas. |
| Seguridad | Priorizar emergencias y formación práctica. | Acceso sencillo y localización de teléfonos; no anteponer un cuestionario a pedir ayuda. |
| Porteo | Cara visible, barbilla libre, espalda sostenida y tomas fuera del portabebés. | Necesidades de prematuros, bebés pequeños o con problemas médicos: pedir asesoramiento individual. |
| BLW/alimentación | Inicio alrededor de seis meses, preparación segura y observación sin diagnosticar. | Otras formas de alimentación, atragantamiento/alergias y alimentos que evitar por edad. |
| Gestos/comunicación | Juego sin exigir resultados ni prometer adelantar el habla. | Enlace desde Primeras palabras y consulta ante preocupaciones de audición/comunicación. |
| Desarrollo | Diferenciar recuerdo y evaluación; consultar pérdida de habilidades. | Prematuridad y acceso sin etiquetas de retraso automáticas. |
| Posparto | Seguir indicaciones individuales y pedir apoyo sin esperar. | Más utilidad práctica y señales para atención urgente, con revisión profesional. |
| Primeros pasos | Juego acompañado y sin forzar etapas. | Revisar seguridad del entorno; mantener ausencia de ejercicios terapéuticos prescritos por la app. |

## Ampliaciones que sí aportarían valor

1. **Resumen para la consulta, separado del recuerdo para Instagram.** Elegir periodo, bebé y qué incluir: medidas con unidades/fechas, tratamientos transcritos, tomas anotadas, reacciones observadas y preguntas. Etiqueta visible de registros familiares que pueden estar incompletos. Sin horóscopo ni frases que parezcan una conclusión clínica. Guardado y exportación voluntarios, sin necesidad de servidores.
2. **Biblioteca breve por etapa.** Ofrecer información pertinente según edad, permitiendo consultar cualquier ficha. No construir un diagnóstico a partir del perfil ni bloquear registros por edad.
3. **Fichas sin conexión con fuentes y revisión editorial.** Lo esencial debe estar en la app; un enlace externo no puede ser el único lugar donde se explica pedir ayuda. Reservar «revisado por pediatra» para cuando un profesional identificado revise de verdad la versión correspondiente.
4. **Recuerdos sin evaluación.** Mantener astrología opcional como detalle cultural/decorativo; no atribuir personalidad, sueño, salud o desarrollo al signo. Mantener «más escuchada» en estadísticas: reproducción no prueba preferencia del bebé ni eficacia.

## Orden propuesto de desarrollo y verificación

**Primero:** medicación, biberón, pañales, audio y límites de crecimiento. Corregir las decisiones de interfaz junto a las advertencias. No basta añadir otro disclaimer general.

**Después:** registro de reacciones/alimentos, dosis de vacunas, acceso a sueño seguro, recuerdos/hitos y objetivo de agua opcional. Mantener compatibilidad de los datos locales y separación entre hermanos.

**Por último:** las nuevas fichas y el resumen para consulta, con revisión humana del texto clínico antes de presentarlo como contenido validado. No hace falta añadir base de datos ni subir datos de bebés para estas mejoras.

Casos a comprobar al implementar:

- Dos bebés con un medicamento de igual nombre; concentraciones diferentes; registro pasado, duplicado, pausado y sin dosis anotada. Nunca calcular una dosis por peso ni recuperar horarios omisos automáticamente.
- Bebida seleccionada para la fecha de una toma de un bebé pequeño, registro sin perfil, corrección de unidades y exportación. Nunca borrar ni reescribir el dato original para ajustarlo a una recomendación.
- Heces pálidas, rojas, negras y meconio; un aviso informa y permite registrar, sin asegurar que todo está bien por no existir aviso.
- Bebé nacido antes de término; sexo de referencia desconocido; medida fuera del periodo de tabla; 3500 escrito en kg y dato atípico real confirmado. No inventar el percentil clínico.
- Cambio de sonido, bloqueo, temporizador, llamada, desconexión Bluetooth y restauración de combinación en varios dispositivos. Las pruebas digitales no sustituyen medición acústica.
- Exportación de consulta: datos incompletos, periodo vacío y selección de información. El usuario decide qué comparte; el documento no se confunde con un informe médico.

## Comprobaciones realizadas y límites

- Lectura del código y textos citados, contraste con las fuentes enlazadas, accesibles al realizar la revisión.
- `npm test`: **123 pruebas superadas**.
- `npm run typecheck`: **sin errores**.
- Ninguna modificación en funciones o contenidos de la aplicación. Solo se crea este informe.
- No se han ejecutado borrados, introducido registros familiares reales, publicado contenidos, compilado APK ni comprobado esta revisión en el Pixel.
- No se ha realizado una nueva escucha comparativa de todos los audios ni mediciones de presión sonora. Tampoco se han validado clínicamente algoritmos, traducciones futuras, exactitud de cada celda OMS o pautas de vacunación territoriales. El idioma activo actual está fijado a español en `services/LanguageContext.tsx`; cadenas históricas no visibles no se consideran por sí solas un consejo expuesto a la familia.
- Los artículos consultados tienen distintas fechas de actualización; se citan por su contenido pertinente, no como prueba de que exista una recomendación universal para toda situación. Una auditoría documental reduce incertidumbres; no elimina la necesidad de revisar el texto clínico y probar el comportamiento real.
