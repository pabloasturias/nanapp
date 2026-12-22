# Pool de revisión de Nanapp

Actualizado el 6 de diciembre de 2026: 33 entradas. Se conservan errores, riesgos, mejoras e hipótesis separados. Esta pasada corrige los problemas concretos de menú/escritura y confirma NAN-027; no completa todas las correcciones anteriores. Fuente viva: [pool-revision-nanapp.json](pool-revision-nanapp.json).

## Prioridad alta

|ID|Hallazgo|Estado|
|---|---|---|
|NAN-001|Configuración apuntando a una voz retirada|abierto|
|NAN-018|Vacunas resalta un bebé y puede guardar para otro durante cambio pendiente|abierto|
|NAN-020|Método de medida desconocido se presenta como longitud tumbado|abierto|
|NAN-022|Aviso nativo persistente sin fila visible en Mis avisos|abierto|
|NAN-023|Aviso puntual vencido durante permisos aparece pendiente sin alarma|abierto|
|NAN-024|Volumen o silencio aparentan aplicarse si falla el control Android|abierto|
|NAN-030|Campos ocultos al escribir: desplazamiento inoperante y viewport incompleto|corregido_codigo_pendiente_dispositivo|

## Prioridad media

|ID|Hallazgo|Estado|
|---|---|---|
|NAN-002|Las noches que cruzan medianoche desaparecen de la tendencia semanal|abierto|
|NAN-003|La vista de 24 horas pierde 2 horas y 24 minutos|abierto|
|NAN-004|El resumen para consulta omite tiempos de lactancia manuales|abierto|
|NAN-005|El diario materno atribuye una racha actual a anotaciones antiguas|abierto|
|NAN-006|Un toque en la duración puede quitar el apagado automático|abierto|
|NAN-007|Atrás no cierra el panel de duraciones|abierto|
|NAN-008|Algunos diálogos permiten que el foco alcance controles del fondo|abierto|
|NAN-009|El widget admite un tamaño donde casi no cabe el texto|abierto|
|NAN-019|Cerrar Ajustes desmonta el perfil durante su guardado|abierto|
|NAN-021|Autoguardado materno rechazado deja de verse al reabrir|abierto|
|NAN-027|Perfil anidado puede desbordar a 320 px con texto grande|corregido_codigo_pendiente_dispositivo|
|NAN-028|Temporizador cambia de criterio entre app y notificación|pendiente_criterio|
|NAN-029|Sobre Nanapp abre información y deshace su navegación|corregido_codigo_pendiente_dispositivo|
|NAN-032|Lote de historias interrumpido dejó dependencias de TypeScript ausentes|corregido_codigo_pendiente_dispositivo|
|NAN-033|Aviso de seguridad pendiente en tar de herramientas Capacitor|abierto|

## Prioridad baja

|ID|Hallazgo|Estado|
|---|---|---|
|NAN-010|Atrás de Estadísticas anuncia un destino equivocado|abierto|
|NAN-011|Un libro aparece como producto de descanso|abierto|
|NAN-012|Pausar ruido de fondo durante conversación y juego|propuesto|
|NAN-013|Sugerencias de Academia desde etapas tempranas|propuesto|
|NAN-014|Más ejemplos de juego y señales de pausa|propuesto|
|NAN-015|Descripción neutral de rabietas|propuesto|
|NAN-016|Composición de recuerdos con pocos eventos|propuesto|
|NAN-017|Descripciones específicas de productos|propuesto|
|NAN-025|Fechas mezclan el idioma fijado con el del teléfono|abierto|
|NAN-026|Nombre de archivo usa día UTC y puede discrepar del día local|abierto|
|NAN-031|Enlace de valoración usa un paquete Android distinto|corregido_codigo_pendiente_dispositivo|

### NAN-001 · Configuración apuntando a una voz retirada

Referencias: [App.tsx:119](C:/Users/Pablo/Desktop/nanapp/App.tsx:119), [VoiceModal.tsx:28](C:/Users/Pablo/Desktop/nanapp/components/VoiceModal.tsx:28), [useAudioEngine.ts:34](C:/Users/Pablo/Desktop/nanapp/services/hooks/useAudioEngine.ts:34), [App.tsx:165](C:/Users/Pablo/Desktop/nanapp/App.tsx:165).

Guardar ajustes del bebé con Tu voz, retirar la última grabación y reabrir deja el preset PARENT_VOICE aunque la biblioteca esté vacía. La reproducción lo rechaza correctamente, pero la interfaz arranca el temporizador igualmente. Reproducción en memoria: biblioteca selectedId:null/recordings:[] y preset personal seleccionan PARENT_VOICE; el hook real devuelve false.

Corrección: resolver la disponibilidad del sonido al leer el preset, proponer grabar/elegir otra voz o una nana disponible y arrancar el temporizador únicamente cuando se acepte reproducir. Añadir regresión para retirada de última voz y reinicio con preset residual.

Estado: abierto. Evidencia: reproduccion_logica_y_codigo.

Aceptación: Preset reproducible y contador solo tras aceptar play.

Regresión: Preset reproducible y contador solo tras aceptar play. Incluir el escenario descrito y un caso normal de control.

Referencias: [App.tsx:119](C:/Users/Pablo/Desktop/nanapp/App.tsx:119), [components/VoiceModal.tsx:28](C:/Users/Pablo/Desktop/nanapp/components/VoiceModal.tsx:28), [services/hooks/useAudioEngine.ts:34](C:/Users/Pablo/Desktop/nanapp/services/hooks/useAudioEngine.ts:34), [App.tsx:165](C:/Users/Pablo/Desktop/nanapp/App.tsx:165).

### NAN-002 · Las noches que cruzan medianoche desaparecen de la tendencia semanal

Referencia: [SleepWidget.tsx:269](C:/Users/Pablo/Desktop/nanapp/components/tools/SleepWidget.tsx:269).

El filtro requiere inicio y fin dentro del mismo día. Una noche de 23:00 a 07:00 cuenta 0 minutos en ambos días, frente a 60 y 420 minutos por solapamiento. La revisión central reprodujo esos resultados. El límite dayStart + 86400000 también presupone días locales de 24 horas.

Corrección: sumar la intersección de cada intervalo de sueño con cada día local y obtener el siguiente día mediante calendario, incluyendo cambios horarios. No modificar los registros originales.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Repartir intervalos por día local; medianoche y cambio horario.

Regresión: Repartir intervalos por día local; medianoche y cambio horario. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/SleepWidget.tsx:269](C:/Users/Pablo/Desktop/nanapp/components/tools/SleepWidget.tsx:269).

### NAN-003 · La vista de 24 horas pierde 2 horas y 24 minutos

Referencia: [TimelineChart.tsx:23](C:/Users/Pablo/Desktop/nanapp/components/tools/visualizations/TimelineChart.tsx:23).

El margen del 10 % para dibujar Ahora al 90 % reduce el pasado visible a 21 horas y 36 minutos. También descarta intervalos que empiezan antes del corte aunque continúen dentro de él. Reproducción del componente real: eventos de hace 23 horas y hace 1 hora; solo aparece el segundo. Afecta a sueño y lactancia.

Corrección: definir 24 horas anteriores reales, seleccionar intervalos por solapamiento y recortarlos en los bordes. Dar espacio a la marca actual sin recortar datos prometidos por la etiqueta.

Estado: abierto. Evidencia: reproduccion_logica_y_codigo.

Aceptación: 24 horas completas y selección por solapamiento.

Regresión: 24 horas completas y selección por solapamiento. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/visualizations/TimelineChart.tsx:23](C:/Users/Pablo/Desktop/nanapp/components/tools/visualizations/TimelineChart.tsx:23).

### NAN-004 · El resumen para consulta omite tiempos de lactancia manuales

Referencias: [consultationSummary.ts:31](C:/Users/Pablo/Desktop/nanapp/services/consultationSummary.ts:31), [BreastfeedingWidget.tsx:78](C:/Users/Pablo/Desktop/nanapp/components/tools/BreastfeedingWidget.tsx:78).

La entrada manual y los accesos +10m/+15m guardan durationSeconds y manual:true. El resumen interpreta manual como ausencia de duración: 900 segundos se exportan como «Sin tiempo anotado».

Corrección: mostrar «15 min anotados manualmente» frente a «15 min cronometrados». Reservar la ausencia de tiempo para registros que no tengan una duración válida.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Minutos manuales conservados y distinguidos del cronómetro.

Regresión: Minutos manuales conservados y distinguidos del cronómetro. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/consultationSummary.ts:31](C:/Users/Pablo/Desktop/nanapp/services/consultationSummary.ts:31), [components/tools/BreastfeedingWidget.tsx:78](C:/Users/Pablo/Desktop/nanapp/components/tools/BreastfeedingWidget.tsx:78).

### NAN-005 · El diario materno atribuye una racha actual a anotaciones antiguas

Referencias: [MamaWidget.tsx:79](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:79), [MamaWidget.tsx:247](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:247), [translations.ts:168](C:/Users/Pablo/Desktop/nanapp/services/translations.ts:168).

lowMoodStreak recorre todo el historial sin fecha ni continuidad. Tres anotaciones Agotada de enero, febrero y marzo pueden activar en noviembre «Llevas unos días difíciles», aunque no haya anotaciones recientes. La condición numérica mezcla agotamiento y tristeza. Reproducción del auditor: streak=3, recentMoods=0 y mensaje visible.

Corrección: no inferir una racha de salud. Dejar apoyo siempre accesible; si se conserva un mensaje contextual, describir únicamente anotaciones recientes con fechas reales y sin diagnóstico ni obligación de acumular días para pedir apoyo. La [información del NHS sobre depresión posnatal](https://www.nhs.uk/mental-health/conditions/postnatal-depression/) respalda consultar ante preocupación, sin utilizar esta racha como evaluación.

Estado: abierto. Evidencia: reproduccion_logica_y_codigo.

Aceptación: Solo describir anotaciones recientes, sin inferir diagnóstico.

Regresión: Solo describir anotaciones recientes, sin inferir diagnóstico. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/MamaWidget.tsx:79](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:79), [components/tools/MamaWidget.tsx:247](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:247), [services/translations.ts:168](C:/Users/Pablo/Desktop/nanapp/services/translations.ts:168).

### NAN-006 · Un toque en la duración puede quitar el apagado automático

Referencias: [Controls.tsx:58](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:58), [safetyNotice.ts:47](C:/Users/Pablo/Desktop/nanapp/services/safetyNotice.ts:47).

El control que muestra los minutos también desactiva el temporizador y pasa a Sin límite, sin explicación local. Puede confundirse con el acceso a elegir duración, mientras el aviso promueve uso limitado. El temporizador sí comienza activado; no se ha demostrado daño clínico por este control.

Corrección: separar elegir duración de desactivar apagado, haciendo explícita esa elección. No inventar una duración clínicamente segura. La [orientación AAP sobre ruido y audición](https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx) favorece distancia y periodos breves.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Separar elegir duración de desactivar apagado.

Regresión: Separar elegir duración de desactivar apagado. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/Controls.tsx:58](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:58), [services/safetyNotice.ts:47](C:/Users/Pablo/Desktop/nanapp/services/safetyNotice.ts:47).

### NAN-007 · Atrás no cierra el panel de duraciones

Referencias: [Controls.tsx:48](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:48), [App.tsx:277](C:/Users/Pablo/Desktop/nanapp/App.tsx:277).

El details del reloj no participa en el registro de capas. En Sonidos, abrirlo y pulsar Atrás sigue la ruta que minimiza la aplicación. Confirmado por recorrido del código; pendiente observarlo físicamente.

Corrección: registrar la apertura del panel y consumir Atrás mientras esté abierto, cerrar con Escape y devolver el foco al reloj. No tratar automáticamente todos los details de lectura como ventanas.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Atrás/Escape cierran panel y restauran foco.

Regresión: Atrás/Escape cierran panel y restauran foco. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/Controls.tsx:48](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:48), [App.tsx:277](C:/Users/Pablo/Desktop/nanapp/App.tsx:277).

### NAN-008 · Algunos diálogos permiten que el foco alcance controles del fondo

Referencias: [ManageSoundsModal.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/ManageSoundsModal.tsx:54), [KeepsakeModal.tsx:88](C:/Users/Pablo/Desktop/nanapp/components/KeepsakeModal.tsx:88), [App.tsx:455](C:/Users/Pablo/Desktop/nanapp/App.tsx:455).

Favoritos declara aria-modal sin mover/retener el foco. Recuerdo enfoca Cerrar, pero no completa retención y recuperación. Ajustes y Encuadrar requieren la misma revisión. El defecto de recorrido con teclado se deduce de la estructura; el comportamiento concreto de TalkBack requiere comprobación física.

Corrección: una base común de ventanas con foco inicial, recorrido contenido, recuperación y aislamiento del fondo. Importante: usar portales o separar el fondo; poner inert en el padre actual bloquearía también los modales que contiene. Datos y aviso legal ya usan portales: no están bloqueados por ese inert.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Foco inicial, retenido y recuperado; fondo aislado sin bloquear modal.

Regresión: Foco inicial, retenido y recuperado; fondo aislado sin bloquear modal. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/ManageSoundsModal.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/ManageSoundsModal.tsx:54), [components/KeepsakeModal.tsx:88](C:/Users/Pablo/Desktop/nanapp/components/KeepsakeModal.tsx:88), [App.tsx:455](C:/Users/Pablo/Desktop/nanapp/App.tsx:455).

### NAN-009 · El widget admite un tamaño donde casi no cabe el texto

Referencias: [nanapp_widget_info.xml:2](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/xml/nanapp_widget_info.xml:2), [nanapp_widget.xml:4](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/layout/nanapp_widget.xml:4).

A 130 dp de ancho, restando 12 de margen interior, 88 de controles, 2 de separación y 8 de margen del texto, quedan 20 dp para título/estado. Ambos se truncan a una línea. Es un defecto de composición en el mínimo admitido; el ancho efectivo depende del lanzador.

Corrección: variante compacta con dos controles y descripción accesible, abriendo la app desde la raíz; mostrar texto cuando el ancho lo permita. Conservar tamaño pequeño y los botones de reproducción/pausa.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Widget compacto con play/pausa útiles y texto cuando quepa.

Regresión: Widget compacto con play/pausa útiles y texto cuando quepa. Incluir el escenario descrito y un caso normal de control.

Referencias: [android/app/src/main/res/xml/nanapp_widget_info.xml:2](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/xml/nanapp_widget_info.xml:2), [android/app/src/main/res/layout/nanapp_widget.xml:4](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/layout/nanapp_widget.xml:4).

### NAN-010 · Atrás de Estadísticas anuncia un destino equivocado

Referencias: [StatsView.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/StatsView.tsx:54), [App.tsx:442](C:/Users/Pablo/Desktop/nanapp/App.tsx:442).

La etiqueta accesible dice Volver a herramientas y la acción vuelve a Sonidos. Su superficie normal aproximada es 36 por 36 CSS.

Corrección: etiqueta Volver a sonidos y superficie coherente de 44–48.

Estado: abierto. Evidencia: codigo_y_revision_documental.

Aceptación: Destino accesible correcto y área táctil coherente.

Regresión: Destino accesible correcto y área táctil coherente. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/StatsView.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/StatsView.tsx:54), [App.tsx:442](C:/Users/Pablo/Desktop/nanapp/App.tsx:442).

### NAN-011 · Un libro aparece como producto de descanso

Referencias: [es.json:129](C:/Users/Pablo/Desktop/nanapp/data/products/es.json:129), [productCatalog.ts:21](C:/Users/Pablo/Desktop/nanapp/services/productCatalog.ts:21).

Libros Cuna a Luna (id19) está clasificado sleep, tiene descripción de opción de descanso y sale en Productos, no en Biblioteca. Reproducción con la función actual: inProducts=true, inLibrary=false. No se propone trasladar automáticamente todos los libros-juguete: su categoría puede ser intencional.

Corrección: revisar la categoría y escribir una descripción propia de lectura, manteniendo exactamente el enlace afiliado y su búsqueda intencional.

Estado: abierto. Evidencia: reproduccion_logica_y_codigo.

Aceptación: Libro en categoría y descripción propias, conservando afiliación.

Regresión: Libro en categoría y descripción propias, conservando afiliación. Incluir el escenario descrito y un caso normal de control.

Referencias: [data/products/es.json:129](C:/Users/Pablo/Desktop/nanapp/data/products/es.json:129), [services/productCatalog.ts:21](C:/Users/Pablo/Desktop/nanapp/services/productCatalog.ts:21).

### NAN-012 · Pausar ruido de fondo durante conversación y juego

Relacionar las conversaciones, canciones y juegos con pausar el ruido de fondo. [NHS: aprender a hablar](https://www.nhs.uk/baby/babys-development/play-and-learning/help-your-baby-learn-to-talk/) apoya un entorno de escucha claro. No se ha demostrado que esta app cause retraso del lenguaje. Referencia de implementación: services/careGuides.ts:68.

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/careGuides.ts:68](C:/Users/Pablo/Desktop/nanapp/services/careGuides.ts:68).

### NAN-013 · Sugerencias de Academia desde etapas tempranas

Incluir comunicación y vínculo en las sugerencias desde el nacimiento: AcademyView.tsx:36 prioriza antes de seis meses fiebre, fórmula y leche; desarrollo no aparece hasta doce meses entre las sugerencias. Las demás guías siguen accesibles. Evitar asumir el tipo de alimentación familiar. [NHS: comprender al bebé](https://www.nhs.uk/best-start-in-life/baby/baby-basics/bonding-with-your-baby/understanding-your-baby/).

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/AcademyView.tsx:36](C:/Users/Pablo/Desktop/nanapp/components/AcademyView.tsx:36).

### NAN-014 · Más ejemplos de juego y señales de pausa

Ampliar la guía de juego con actividades breves, sin compras ni métricas de rendimiento, y señales de pausa. Referencia: services/careGuides.ts:80. [CDC: actividades cotidianas](https://www.cdc.gov/act-early/milestones/1-year.html) y NHS anterior son fuentes de orientación; adaptar actividades a la etapa sin convertirlas en plazos obligatorios.

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/careGuides.ts:80](C:/Users/Pablo/Desktop/nanapp/services/careGuides.ts:80).

### NAN-015 · Descripción neutral de rabietas

Quitar la explicación causal única de «Muestra rabietas (independencia)» en services/milestoneCatalog.ts:175, conservando su identificador. El [NHS sobre rabietas](https://www.nhs.uk/baby/babys-development/behaviour/temper-tantrums/) describe varios factores posibles.

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/milestoneCatalog.ts:175](C:/Users/Pablo/Desktop/nanapp/services/milestoneCatalog.ts:175).

### NAN-016 · Composición de recuerdos con pocos eventos

Dar una composición propia a historias mensuales breves: las imágenes existentes con dos acontecimientos y una medida dejan mucho espacio vacío. No hay solape confirmado en los ejemplos inspeccionados. Referencia: services/storyExport.ts:22.

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/storyExport.ts:22](C:/Users/Pablo/Desktop/nanapp/services/storyExport.ts:22).

### NAN-017 · Descripciones específicas de productos

Recuperar valor editorial específico en Descubrir: los 120 artículos tienen features vacías y descripciones largas con la misma fórmula de no verificación. Es prudente no prometer prestaciones sin verificar, pero se puede explicar qué tipo de artículo es, usos y qué comparar, manteniendo los avisos y la monetización. No es evidencia de productos peligrosos.

Estado: propuesto. Evidencia: revision_documental_o_muestra_existente.

Aceptación: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores.

Regresión: Revisión editorial con datos reales, fuentes pertinentes y sin introducir diagnósticos, promesas o cambios de identificadores. Incluir el escenario descrito y un caso normal de control.

Referencias: [data/products/es.json:7](C:/Users/Pablo/Desktop/nanapp/data/products/es.json:7).

### NAN-018 · Vacunas resalta un bebé y puede guardar para otro durante cambio pendiente

Elegir Berta desde Ana con cambio pendiente. Traza reproducida: selectedHighlight=Berta, activeContext=Ana, saveDisabled=false, writtenBabyId=A. La key no remonta hasta confirmar contexto. No se afirma que ocurra después del cambio confirmado.

Estado: abierto. Evidencia: componente_actual_con_adaptador_diferido.

Aceptación: Indicador y destino coinciden; impedir guardado ambiguo durante cambio lento, fallido o exitoso.

Regresión: Indicador y destino coinciden; impedir guardado ambiguo durante cambio lento, fallido o exitoso. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/VaccinesWidget.tsx:91](C:/Users/Pablo/Desktop/nanapp/components/tools/VaccinesWidget.tsx:91), [services/BabyContext.tsx:43](C:/Users/Pablo/Desktop/nanapp/services/BabyContext.tsx:43).

### NAN-019 · Cerrar Ajustes desmonta el perfil durante su guardado

Submit pendiente → Cerrar o fondo → rechazo. Traza: save-start,parent-close,save-failed-after-parent-close. El error solo queda en el formulario cerrado.

Estado: abierto. Evidencia: componentes_actuales_con_promesa_diferida.

Aceptación: Todas las salidas respetan guardado pendiente y, ante fallo, conservan campos/error/reintento visibles.

Regresión: Todas las salidas respetan guardado pendiente y, ante fallo, conservan campos/error/reintento visibles. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/SettingsModal.tsx:75](C:/Users/Pablo/Desktop/nanapp/components/SettingsModal.tsx:75), [components/BabyProfileForm.tsx:14](C:/Users/Pablo/Desktop/nanapp/components/BabyProfileForm.tsx:14).

### NAN-020 · Método de medida desconocido se presenta como longitud tumbado

Sin indicar es valor inicial del formulario. unknown/ausente muestran Longitud tumbado y referencias OMS; standing se excluye. El relato transforma incluso talla de pie en longitud. No se ha demostrado daño clínico. Fuente: https://www.aap.org/en/patient-care/newborn-infant-and-early-childhood-nutrition/newborn-and-infant-nutrition-assessment-tools/anthropometric-measurements/

Estado: abierto. Evidencia: componente_actual_y_funciones.

Aceptación: Desconocido permanece neutral; referencias solo con método pertinente confirmado; conservar método en relato/PDF sin convertir centímetros.

Regresión: Desconocido permanece neutral; referencias solo con método pertinente confirmado; conservar método en relato/PDF sin convertir centímetros. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/visualizations/GrowthChart.tsx:15](C:/Users/Pablo/Desktop/nanapp/components/tools/visualizations/GrowthChart.tsx:15), [services/babyStory.ts:41](C:/Users/Pablo/Desktop/nanapp/services/babyStory.ts:41).

### NAN-021 · Autoguardado materno rechazado deja de verse al reabrir

Fallar Preferences.set al añadir hidratación. Reproducción central: visibleBefore=2,mirrorRecords=2,nativeRecords=1,visibleAfterReopen=1. Existe aviso global: no es silencioso. No se pierden registros nativos anteriores; se pierde visibilidad de la nueva entrada no confirmada aunque exista en espejo.

Estado: abierto. Evidencia: SyncStorage_actual_con_fallo_inyectado.

Aceptación: Estado pendiente/reintento y recuperación que no descarte sin explicar una entrada recuperable; no sustituir ciegamente datos nativos por espejo antiguo.

Regresión: Estado pendiente/reintento y recuperación que no descarte sin explicar una entrada recuperable; no sustituir ciegamente datos nativos por espejo antiguo. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/MamaWidget.tsx:62](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:62), [services/StorageService.ts:28](C:/Users/Pablo/Desktop/nanapp/services/StorageService.ts:28).

### NAN-022 · Aviso nativo persistente sin fila visible en Mis avisos

Programar y simular interrupción antes de guardar JSON: nativePending=[{id:1503600000,repeat:true}],localReminderRows=[]. También posible si guardar y cancelar compensatoriamente fallan. La caída física del proceso no se ha probado.

Estado: abierto. Evidencia: funcion_actual_con_adaptador_persistente.

Aceptación: Intención duradera y reconciliación; todo aviso propio pendiente puede verse/cancelarse individualmente después de reabrir.

Regresión: Intención duradera y reconciliación; todo aviso propio pendiente puede verse/cancelarse individualmente después de reabrir. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/reminders.ts:29](C:/Users/Pablo/Desktop/nanapp/services/reminders.ts:29), [components/tools/RemindersWidget.tsx:13](C:/Users/Pablo/Desktop/nanapp/components/tools/RemindersWidget.tsx:13).

### NAN-023 · Aviso puntual vencido durante permisos aparece pendiente sin alarma

Preparar 08:01 a las 08:00:30; conceder permiso 90 s después. minutesPast=1,scheduleStillCalled=true,storedActive=true. El plugin descarta at pasado sin rechazar llamada y conserva ID en su almacén; getPending no demuestra entrega.

Estado: abierto. Evidencia: funcion_actual_y_fuente_del_plugin_instalado.

Aceptación: Revalidar fecha después de permisos y antes de programar; pedir otra hora si venció, sin mostrar éxito. Probar puntual/diario/permiso denegado.

Regresión: Revalidar fecha después de permisos y antes de programar; pedir otra hora si venció, sin mostrar éxito. Probar puntual/diario/permiso denegado. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/reminders.ts:27](C:/Users/Pablo/Desktop/nanapp/services/reminders.ts:27).

### NAN-024 · Volumen o silencio aparentan aplicarse si falla el control Android

En reproducción activa, rechazar setVolume. Traza: appVolume=.1,savedVolume=.1,nativeOutputUnchanged=true,toasts=[]. El mismo efecto gestiona mute y getState no devuelve volumen para resincronizar. No demuestra un nivel acústico ni daño.

Estado: abierto. Evidencia: hook_actual_con_API_rechazada.

Aceptación: Mostrar fallo/pendiente y no fingir cambio confirmado; recuperación coherente, respuestas fuera de orden y vuelta al primer plano.

Regresión: Mostrar fallo/pendiente y no fingir cambio confirmado; recuperación coherente, respuestas fuera de orden y vuelta al primer plano. Incluir el escenario descrito y un caso normal de control.

Referencias: [services/hooks/useAudioEngine.ts:116](C:/Users/Pablo/Desktop/nanapp/services/hooks/useAudioEngine.ts:116), [android/app/src/main/java/com/pabloasturias/nanapp/AudioForegroundService.java:792](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/java/com/pabloasturias/nanapp/AudioForegroundService.java:792).

### NAN-025 · Fechas mezclan el idioma fijado con el del teléfono

App española en teléfono en-US: locale implícito permite formatos MM/DD o AM/PM entre textos españoles. No implica que toda la app se traduzca a inglés.

Estado: abierto. Evidencia: codigo.

Aceptación: Un criterio explícito de presentación, probado con teléfono es-ES y en-US.

Regresión: Un criterio explícito de presentación, probado con teléfono es-ES y en-US. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/tools/VaccinesWidget.tsx:198](C:/Users/Pablo/Desktop/nanapp/components/tools/VaccinesWidget.tsx:198), [components/BackupPanel.tsx:77](C:/Users/Pablo/Desktop/nanapp/components/BackupPanel.tsx:77).

### NAN-026 · Nombre de archivo usa día UTC y puede discrepar del día local

Madrid 24/11 a las00:30 → toISOString genera sufijo2026-11-23 en imagen/copia. No cambia el contenido del registro.

Estado: abierto. Evidencia: calculo_fecha.

Aceptación: Fecha de nombre coherente con la presentada, o UTC expresamente identificado; probar bordes de día.

Regresión: Fecha de nombre coherente con la presentada, o UTC expresamente identificado; probar bordes de día. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/KeepsakeModal.tsx:82](C:/Users/Pablo/Desktop/nanapp/components/KeepsakeModal.tsx:82), [components/BackupPanel.tsx:68](C:/Users/Pablo/Desktop/nanapp/components/BackupPanel.tsx:68).

### NAN-027 · Perfil anidado puede desbordar a 320 px con texto grande

Márgenes anidados dejan aproximadamente140px al formulario con raíz20px; fila Cancelar/Guardar puede no caber. No hay observación física ni captura que confirme el resultado.
2026-12-06: confirmado: Guardar perfil llegaba a x328.97 en pantalla de320. Se redujeron anidamientos y se apiló el pie en móvil; nuevo límite derecho267px, con entrada214px de ancho. No prueba TalkBack ni IME físico.

Estado: corregido_codigo_pendiente_dispositivo. Evidencia: Chromium real a320px y texto20px; teclado simulado.

Aceptación: Confirmar o descartar con captura/interacción a320px y texto Más grande; si ocurre, reducir anidamiento o apilar pie.

Regresión: Confirmar o descartar con captura/interacción a320px y texto Más grande; si ocurre, reducir anidamiento o apilar pie. Incluir el escenario descrito y un caso normal de control.

Referencias: [components/SettingsModal.tsx:87](C:/Users/Pablo/Desktop/nanapp/components/SettingsModal.tsx:87), [components/BabyProfileForm.tsx:25](C:/Users/Pablo/Desktop/nanapp/components/BabyProfileForm.tsx:25).

### NAN-028 · Temporizador cambia de criterio entre app y notificación

Con15min configurados y1min restante, cambiar nana en app envía900s; desde notificación conserva unos60s. Documentación nativa anterior explicita conservar restante; fijar criterio global antes de cambiarlo.

Estado: pendiente_criterio. Evidencia: trazas_codigo.

Aceptación: Decidir apagado por sesión o por sonido y aplicarlo en app/notificación/widget; probar pausa y anterior/siguiente.

Regresión: Decidir apagado por sesión o por sonido y aplicarlo en app/notificación/widget; probar pausa y anterior/siguiente. Incluir el escenario descrito y un caso normal de control.

Referencias: [App.tsx:165](C:/Users/Pablo/Desktop/nanapp/App.tsx:165), [docs/datos-lectura-reproductor-2026-10-31.md:39](C:/Users/Pablo/Desktop/nanapp/docs/datos-lectura-reproductor-2026-10-31.md:39).

### NAN-029 · Sobre Nanapp abre información y deshace su navegación

Settings ejecutaba onGoToStory seguido de onClose (history.back). Reproducción real: después de pulsar queda {tab:audio,modal:settings}. Corregido a una sola navegación; además permite cerrar el menú si el destino ya es la pestaña activa.

Estado: corregido_codigo_pendiente_dispositivo. Evidencia: revision_2026-12-06.

Aceptación: Pulsar la opción desde distintas pestañas y desde la propia información: destino story y menú cerrado, tras asentarse el historial.

Regresión: Pulsar la opción desde distintas pestañas y desde la propia información: destino story y menú cerrado, tras asentarse el historial.

Referencias: [components/SettingsModal.tsx:264](C:/Users/Pablo/Desktop/nanapp/components/SettingsModal.tsx:264), [App.tsx:223](C:/Users/Pablo/Desktop/nanapp/App.tsx:223).

### NAN-030 · Campos ocultos al escribir: desplazamiento inoperante y viewport incompleto

Primeras palabras: con360px visibles el textarea quedaba y432..526. El fieldset mostraba clientHeight176/scrollHeight459 pero scrollTop seguía0 incluso al asignarlo. Se pasó el scroll a un div real, con adaptación compartida al viewport, rescate del campo tras foco/entrada/resize, offset visual y adjustResize nativo. Caso posterior y160..254. Hay pruebas Chromium con teclado simulado; no demuestra teclado Android físico.

Estado: corregido_codigo_pendiente_dispositivo. Evidencia: revision_2026-12-06.

Aceptación: Texto y selección conservados; campo dentro del área visible y del contenedor, a393/320px, texto normal/grande y offset24; cierre de teclado restaura espacio. Repetir en Pixel.

Regresión: Texto y selección conservados; campo dentro del área visible y del contenedor, a393/320px, texto normal/grande y offset24; cierre de teclado restaura espacio. Repetir en Pixel.

Referencias: [components/RecordDialog.tsx:32](C:/Users/Pablo/Desktop/nanapp/components/RecordDialog.tsx:32), [services/keyboardViewport.ts:25](C:/Users/Pablo/Desktop/nanapp/services/keyboardViewport.ts:25), [android/app/src/main/AndroidManifest.xml:26](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/AndroidManifest.xml:26).

### NAN-031 · Enlace de valoración usa un paquete Android distinto

SupportModal apuntaba a com.nanapp.android, mientras Capacitor usa com.pabloasturias.nanapp. Corregida identidad y añadida regresión que compara el href real con la configuración. Esto no afirma que la ficha esté publicada ni comprueba Google Play.

Estado: corregido_codigo_pendiente_dispositivo. Evidencia: revision_2026-12-06.

Aceptación: El enlace apunta al ID de la APK; comprobar disponibilidad de ficha al preparar publicación.

Regresión: El enlace apunta al ID de la APK; comprobar disponibilidad de ficha al preparar publicación.

Referencias: [components/SupportModal.tsx:11](C:/Users/Pablo/Desktop/nanapp/components/SupportModal.tsx:11).

### NAN-032 · Lote de historias interrumpido dejó dependencias de TypeScript ausentes

La primera comprobación de hoy falló: faltaban displayDates, growthLabels y StoryMonth.heightMethod en dos archivos sociales creados antes de la interrupción. Se completaron helpers y metadato opcional. Esta reparación deja el proyecto válido; no completa por sí sola la experiencia social anterior ni el resto del pool.

Estado: corregido_codigo_pendiente_dispositivo. Evidencia: revision_2026-12-06.

Aceptación: TypeScript resuelve módulos y metadatos; marcar por separado la integración y validación visual de la función social.

Regresión: TypeScript resuelve módulos y metadatos; marcar por separado la integración y validación visual de la función social.

Referencias: [services/displayDates.ts:5](C:/Users/Pablo/Desktop/nanapp/services/displayDates.ts:5), [services/growthLabels.ts:2](C:/Users/Pablo/Desktop/nanapp/services/growthLabels.ts:2), [services/babyStory.ts:7](C:/Users/Pablo/Desktop/nanapp/services/babyStory.ts:7).

### NAN-033 · Aviso de seguridad pendiente en tar de herramientas Capacitor

npm audit de6dic detectó avisos en cross-spawn, minimatch y tar. npm audit fix --ignore-scripts corrigió los dos primeros y actualizó tar dentro de su rango, pero queda1aviso alto en tar7.5.24 de @capacitor/cli8.3.3. Las versiones8.3–8.6 consultadas siguen dependiendo de tar^7.5.3. No se fuerza una actualización mayor ni se afirma explotación; es herramienta de desarrollo, no código de reproducción Android.

Estado: abierto. Evidencia: revision_2026-12-06.

Aceptación: Actualizar mediante una ruta soportada/verificada y repetir auditoría del árbol; no ocultar mediante excepción ni forzar major sin comprobar.

Regresión: Actualizar mediante una ruta soportada/verificada y repetir auditoría del árbol; no ocultar mediante excepción ni forzar major sin comprobar.

Referencias: [package.json:36](C:/Users/Pablo/Desktop/nanapp/package.json:36).

## Dispositivo y descartes

- PIX-01: Actualizar conservando registros, perfiles y voces — pendiente_dispositivo
- PIX-02: Bloqueo/segundo plano/pausa y apagado real — pendiente_dispositivo
- PIX-03: Bluetooth, llamadas y desconexión — pendiente_dispositivo
- PIX-04: Widget mínimo, arranque frío y voz preparada — pendiente_dispositivo
- PIX-05: Guardar/compartir imagen y PDF con luna y foto; carpeta/cancelación — pendiente_dispositivo
- PIX-06: Copia cifrada y restauración con datos ficticios de varios bebés — pendiente_dispositivo
- PIX-07: TalkBack, teclado, foco y texto grande — pendiente_dispositivo
- PIX-08: Batería, arranque y muchos registros — pendiente_dispositivo
- PIX-09: Entrega de avisos tras permisos/reinicio/cambio horario — pendiente_dispositivo

- DESC-01: Edición de vacuna persiste tras confirmar otro bebé. La key de ToolsView remonta el componente. La ventana ANTERIOR a confirmación es NAN-018 y sí se reprodujo.
- DESC-02: Toda lactancia manual carece de minutos. Guarda minutos explícitos. El resumen es NAN-004, no un hallazgo adicional.
- DESC-03: inert bloquea Datos y aviso legal. Ambos usan portales fuera del padre inerte.
- DESC-04: Compartir cancelado siempre anuncia compartido. El mensaje actual dice Selector para compartir abierto.
- DESC-05: Android backup contradice necesariamente nube propia inexistente. Tus datos explica las copias del sistema.
- DESC-06: Los40avisos lint son40bugs. Compatibilidad/mantenimiento y errores confirmados son categorías diferentes.
