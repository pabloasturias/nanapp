# Auditoría técnica, desarrollo infantil y diseño de Nanapp

24 de noviembre de 2026. Proyecto revisado: C:/Users/Pablo/Desktop/nanapp.

## Alcance y método

Tres agentes independientes revisaron la aplicación con enfoques técnico, pedagógico de desarrollo temprano y diseño/usabilidad. La revisión central contrastó los hallazgos contra el código y reprodujo adicionalmente los cálculos de sueño y la clasificación del catálogo. Se revisaron los recorridos de sonidos y voz, perfiles, datos y copias, herramientas, Academia, Descubrir, recuerdos, exportación y componentes nativos de Android. No se ha cambiado código ni generado una APK para esta auditoría.

TypeScript pasó y las 191 pruebas actuales pasaron (0 fallos, 0 omitidas). Resultado en output/validation/auditoria-multiple-2026-11-24.txt. Las reproducciones adicionales usan datos ficticios, funciones/componentes actuales y dependencias simuladas; no sustituyen pruebas físicas. No se ha realizado una interacción completa en Pixel ni una validación clínica humana.

No se confirmó un nuevo problema P0/P1 ni una nueva pérdida de datos. Esto no demuestra su ausencia en todos los recorridos. La revisión documental no identificó una recomendación clínica peligrosa confirmada en los contenidos examinados.

## Errores técnicos confirmados

### T1 · P2 · Configuración apuntando a una voz retirada

Referencias: [App.tsx:119](C:/Users/Pablo/Desktop/nanapp/App.tsx:119), [VoiceModal.tsx:28](C:/Users/Pablo/Desktop/nanapp/components/VoiceModal.tsx:28), [useAudioEngine.ts:34](C:/Users/Pablo/Desktop/nanapp/services/hooks/useAudioEngine.ts:34), [App.tsx:165](C:/Users/Pablo/Desktop/nanapp/App.tsx:165).

Guardar ajustes del bebé con Tu voz, retirar la última grabación y reabrir deja el preset PARENT_VOICE aunque la biblioteca esté vacía. La reproducción lo rechaza correctamente, pero la interfaz arranca el temporizador igualmente. Reproducción en memoria: biblioteca selectedId:null/recordings:[] y preset personal seleccionan PARENT_VOICE; el hook real devuelve false.

Corrección: resolver la disponibilidad del sonido al leer el preset, proponer grabar/elegir otra voz o una nana disponible y arrancar el temporizador únicamente cuando se acepte reproducir. Añadir regresión para retirada de última voz y reinicio con preset residual.

### T2 · P2 · Las noches que cruzan medianoche desaparecen de la tendencia semanal

Referencia: [SleepWidget.tsx:269](C:/Users/Pablo/Desktop/nanapp/components/tools/SleepWidget.tsx:269).

El filtro requiere inicio y fin dentro del mismo día. Una noche de 23:00 a 07:00 cuenta 0 minutos en ambos días, frente a 60 y 420 minutos por solapamiento. La revisión central reprodujo esos resultados. El límite dayStart + 86400000 también presupone días locales de 24 horas.

Corrección: sumar la intersección de cada intervalo de sueño con cada día local y obtener el siguiente día mediante calendario, incluyendo cambios horarios. No modificar los registros originales.

### T3 · P2 · La vista de 24 horas pierde 2 horas y 24 minutos

Referencia: [TimelineChart.tsx:23](C:/Users/Pablo/Desktop/nanapp/components/tools/visualizations/TimelineChart.tsx:23).

El margen del 10 % para dibujar Ahora al 90 % reduce el pasado visible a 21 horas y 36 minutos. También descarta intervalos que empiezan antes del corte aunque continúen dentro de él. Reproducción del componente real: eventos de hace 23 horas y hace 1 hora; solo aparece el segundo. Afecta a sueño y lactancia.

Corrección: definir 24 horas anteriores reales, seleccionar intervalos por solapamiento y recortarlos en los bordes. Dar espacio a la marca actual sin recortar datos prometidos por la etiqueta.

### T4 · P2 · El resumen para consulta omite tiempos de lactancia manuales

Referencias: [consultationSummary.ts:31](C:/Users/Pablo/Desktop/nanapp/services/consultationSummary.ts:31), [BreastfeedingWidget.tsx:78](C:/Users/Pablo/Desktop/nanapp/components/tools/BreastfeedingWidget.tsx:78).

La entrada manual y los accesos +10m/+15m guardan durationSeconds y manual:true. El resumen interpreta manual como ausencia de duración: 900 segundos se exportan como «Sin tiempo anotado».

Corrección: mostrar «15 min anotados manualmente» frente a «15 min cronometrados». Reservar la ausencia de tiempo para registros que no tengan una duración válida.

## Interpretación de registros y coherencia de uso

### C1 · P2 · El diario materno atribuye una racha actual a anotaciones antiguas

Referencias: [MamaWidget.tsx:79](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:79), [MamaWidget.tsx:247](C:/Users/Pablo/Desktop/nanapp/components/tools/MamaWidget.tsx:247), [translations.ts:168](C:/Users/Pablo/Desktop/nanapp/services/translations.ts:168).

lowMoodStreak recorre todo el historial sin fecha ni continuidad. Tres anotaciones Agotada de enero, febrero y marzo pueden activar en noviembre «Llevas unos días difíciles», aunque no haya anotaciones recientes. La condición numérica mezcla agotamiento y tristeza. Reproducción del auditor: streak=3, recentMoods=0 y mensaje visible.

Corrección: no inferir una racha de salud. Dejar apoyo siempre accesible; si se conserva un mensaje contextual, describir únicamente anotaciones recientes con fechas reales y sin diagnóstico ni obligación de acumular días para pedir apoyo. La [información del NHS sobre depresión posnatal](https://www.nhs.uk/mental-health/conditions/postnatal-depression/) respalda consultar ante preocupación, sin utilizar esta racha como evaluación.

### C2 · P2 · Un toque en la duración puede quitar el apagado automático

Referencias: [Controls.tsx:58](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:58), [safetyNotice.ts:47](C:/Users/Pablo/Desktop/nanapp/services/safetyNotice.ts:47).

El control que muestra los minutos también desactiva el temporizador y pasa a Sin límite, sin explicación local. Puede confundirse con el acceso a elegir duración, mientras el aviso promueve uso limitado. El temporizador sí comienza activado; no se ha demostrado daño clínico por este control.

Corrección: separar elegir duración de desactivar apagado, haciendo explícita esa elección. No inventar una duración clínicamente segura. La [orientación AAP sobre ruido y audición](https://www.healthychildren.org/English/safety-prevention/all-around/Pages/how-noise-affects-your-child.aspx) favorece distancia y periodos breves.

## Diseño y navegación

### D1 · P2 · Atrás no cierra el panel de duraciones

Referencias: [Controls.tsx:48](C:/Users/Pablo/Desktop/nanapp/components/Controls.tsx:48), [App.tsx:277](C:/Users/Pablo/Desktop/nanapp/App.tsx:277).

El details del reloj no participa en el registro de capas. En Sonidos, abrirlo y pulsar Atrás sigue la ruta que minimiza la aplicación. Confirmado por recorrido del código; pendiente observarlo físicamente.

Corrección: registrar la apertura del panel y consumir Atrás mientras esté abierto, cerrar con Escape y devolver el foco al reloj. No tratar automáticamente todos los details de lectura como ventanas.

### D2 · P2 · Algunos diálogos permiten que el foco alcance controles del fondo

Referencias: [ManageSoundsModal.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/ManageSoundsModal.tsx:54), [KeepsakeModal.tsx:88](C:/Users/Pablo/Desktop/nanapp/components/KeepsakeModal.tsx:88), [App.tsx:455](C:/Users/Pablo/Desktop/nanapp/App.tsx:455).

Favoritos declara aria-modal sin mover/retener el foco. Recuerdo enfoca Cerrar, pero no completa retención y recuperación. Ajustes y Encuadrar requieren la misma revisión. El defecto de recorrido con teclado se deduce de la estructura; el comportamiento concreto de TalkBack requiere comprobación física.

Corrección: una base común de ventanas con foco inicial, recorrido contenido, recuperación y aislamiento del fondo. Importante: usar portales o separar el fondo; poner inert en el padre actual bloquearía también los modales que contiene. Datos y aviso legal ya usan portales: no están bloqueados por ese inert.

### D3 · P2 · El widget admite un tamaño donde casi no cabe el texto

Referencias: [nanapp_widget_info.xml:2](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/xml/nanapp_widget_info.xml:2), [nanapp_widget.xml:4](C:/Users/Pablo/Desktop/nanapp/android/app/src/main/res/layout/nanapp_widget.xml:4).

A 130 dp de ancho, restando 12 de margen interior, 88 de controles, 2 de separación y 8 de margen del texto, quedan 20 dp para título/estado. Ambos se truncan a una línea. Es un defecto de composición en el mínimo admitido; el ancho efectivo depende del lanzador.

Corrección: variante compacta con dos controles y descripción accesible, abriendo la app desde la raíz; mostrar texto cuando el ancho lo permita. Conservar tamaño pequeño y los botones de reproducción/pausa.

### D4 · P3 · Atrás de Estadísticas anuncia un destino equivocado

Referencias: [StatsView.tsx:54](C:/Users/Pablo/Desktop/nanapp/components/StatsView.tsx:54), [App.tsx:442](C:/Users/Pablo/Desktop/nanapp/App.tsx:442).

La etiqueta accesible dice Volver a herramientas y la acción vuelve a Sonidos. Su superficie normal aproximada es 36 por 36 CSS.

Corrección: etiqueta Volver a sonidos y superficie coherente de 44–48.

### E1 · P3 · Un libro aparece como producto de descanso

Referencias: [es.json:129](C:/Users/Pablo/Desktop/nanapp/data/products/es.json:129), [productCatalog.ts:21](C:/Users/Pablo/Desktop/nanapp/services/productCatalog.ts:21).

Libros Cuna a Luna (id19) está clasificado sleep, tiene descripción de opción de descanso y sale en Productos, no en Biblioteca. Reproducción con la función actual: inProducts=true, inLibrary=false. No se propone trasladar automáticamente todos los libros-juguete: su categoría puede ser intencional.

Corrección: revisar la categoría y escribir una descripción propia de lectura, manteniendo exactamente el enlace afiliado y su búsqueda intencional.

## Mejoras pedagógicas y editoriales, separadas de los errores

- Relacionar las conversaciones, canciones y juegos con pausar el ruido de fondo. [NHS: aprender a hablar](https://www.nhs.uk/baby/babys-development/play-and-learning/help-your-baby-learn-to-talk/) apoya un entorno de escucha claro. No se ha demostrado que esta app cause retraso del lenguaje. Referencia de implementación: services/careGuides.ts:68.
- Incluir comunicación y vínculo en las sugerencias desde el nacimiento: AcademyView.tsx:36 prioriza antes de seis meses fiebre, fórmula y leche; desarrollo no aparece hasta doce meses entre las sugerencias. Las demás guías siguen accesibles. Evitar asumir el tipo de alimentación familiar. [NHS: comprender al bebé](https://www.nhs.uk/best-start-in-life/baby/baby-basics/bonding-with-your-baby/understanding-your-baby/).
- Ampliar la guía de juego con actividades breves, sin compras ni métricas de rendimiento, y señales de pausa. Referencia: services/careGuides.ts:80. [CDC: actividades cotidianas](https://www.cdc.gov/act-early/milestones/1-year.html) y NHS anterior son fuentes de orientación; adaptar actividades a la etapa sin convertirlas en plazos obligatorios.
- Quitar la explicación causal única de «Muestra rabietas (independencia)» en services/milestoneCatalog.ts:175, conservando su identificador. El [NHS sobre rabietas](https://www.nhs.uk/baby/babys-development/behaviour/temper-tantrums/) describe varios factores posibles.
- Dar una composición propia a historias mensuales breves: las imágenes existentes con dos acontecimientos y una medida dejan mucho espacio vacío. No hay solape confirmado en los ejemplos inspeccionados. Referencia: services/storyExport.ts:22.
- Recuperar valor editorial específico en Descubrir: los 120 artículos tienen features vacías y descripciones largas con la misma fórmula de no verificación. Es prudente no prometer prestaciones sin verificar, pero se puede explicar qué tipo de artículo es, usos y qué comparar, manteniendo los avisos y la monetización. No es evidencia de productos peligrosos.

## Prioridad propuesta

1. Corregir T1–T4 y C1: reproducción disponible, integridad de resúmenes y fidelidad a los registros.
2. Corregir C2 y D1–D3: intención del temporizador, navegación, foco y widget compacto.
3. Resolver D4 y E1 y después las ampliaciones pedagógicas y editoriales.
4. Añadir regresiones concretas para los escenarios confirmados; comprobar en el Pixel navegación, TalkBack, teclado, texto grande, voz retirada/reinicio, reproducción suspendida y exportación.

Esta auditoría no cambia la APK del 23 de noviembre. Las observaciones anteriores sobre batería, Bluetooth, llamadas y guardado externo siguen pendientes de comprobación física. No se ha realizado ninguna publicación ni cambio en Play Console.
