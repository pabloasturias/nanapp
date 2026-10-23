# Nanapp: revisión de herramientas y recuerdos

Fecha: 23 de octubre de 2026. Desarrollo local; sin compilación web de producción, sincronización de Capacitor ni generación de APK.

## Resultado

Las 20 herramientas se muestran activas de entrada. La actualización de preferencias se aplica una sola vez; después se respeta lo que la persona decida ocultar. Ocultar no elimina registros. La biblioteca tiene búsqueda que ignora acentos y cuatro grupos: Su historia, Día a día, Cuidados y Para ti.

La nana conserva su lugar como función principal. La nueva historia mensual es una herramienta complementaria que reúne registros reales por bebé, con un PDF independiente del recuerdo musical. Los datos continúan guardándose en el dispositivo.

## Revisión de cada herramienta

| Herramienta | Cambios y comprobaciones |
|---|---|
| Su historia mes a mes | Nueva cronología por meses de vida, medidas reales del mes, hitos, palabras, dientes y recuerdos propios. Añadir, editar y retirar recuerdos; lectura desplegable para textos largos. PDF de un mes o de los meses con registros, con continuación de páginas. Guardado y exportación comprobados en navegador. |
| Crecimiento | Conserva sus gráficas, referencias y edición existentes. Integrado en el resumen mensual. Formulario compartido con cierre y ayuda adecuados. Medidas retrospectivas guardadas y reunidas con hitos y palabras en la prueba visual. |
| Hitos | Primera vez con título propio, fecha y contexto emocional. Catálogo opcional sin objetivos por edad. Edición explícita en lugar de borrar al tocar. Registros históricos compatibles. Un hito ficticio guardado y visible en su mes. |
| Primeras palabras | Retirado el micrófono decorativo. Se guardan palabra, pronunciación tal como la decía, fecha y contexto. Búsqueda y edición. Guardado real comprobado. |
| Dentición | Dientes identificables para lectores de pantalla; fecha y recuerdo conservados al editar. Sin predicciones de erupción por edad. Formulario con guardado duradero. Un diente guardado y recuperado tras recargar. |
| Lactancia | Cronómetro por bebé que conserva lado, pausa y tiempo al salir; tiempo calculado desde el reloj, sin depender de que la pantalla siga abierta. Retirados el falso fin estimado y la instrucción automática de qué pecho toca. Guardado real de una toma pausada de 20 segundos. |
| Biberón | Revisado el formulario existente, borrador, unidad, historial, edición, retirada recuperable y cantidades diarias. Cabecera común y guardado compartido visibles; se conserva la implementación ya probada. |
| Extractor | Conserva cantidad y cronómetro al salir. Guarda los segundos reales. Historial con edición de cantidad/fecha y retirada recuperable. Total anotado deja de llamarse stock. Los registros de ambos pechos no se dividen mediante una estimación. Extracción de ejemplo: 85 ml, lado derecho, 1:32; comprobada al reabrir. |
| Pañales | Registro rápido sin expulsar de la herramienta, anotación retrospectiva con nota y consulta de otros días. Los totales de hoy siguen separados del día consultado. Retirada por identidad del registro y recuperación en Ajustes. |
| Sueño | Un sueño en curso se encuentra aunque exista otro registro manual posterior. Guardado del inicio/final con confirmación de persistencia. Formulario de sueño anterior con horas válidas; omitir motivo también termina el sueño. Acceso real a Mis nanas. |
| Alimentación | Diario con alimento, fecha, observación y notas; búsqueda, edición y retirada. Se eliminan diagnósticos automáticos por coincidencias de texto y contadores que aparentaban detectar alergias. |
| Rutina | Horas válidas, actividades ordenadas, edición y retirada. Se presenta como una guía flexible escrita por la familia, sin simular alarmas. |
| Botiquín | Confirmación antes de anotar una toma, fecha/hora modificable, dosis que la persona escribió y retirada de anotaciones equivocadas. Sin cálculo de dosis. Historial completo y controles con nombre accesible. |
| Agenda médica | Añadir/editar motivo, lugar y hora local. Preparación con casillas que se guardan. Citas próximas y realizadas separadas. Exportación real ICS para abrir en el calendario y configurar allí un aviso; se retira la notificación de navegador que no era fiable. Cita futura y archivo ICS comprobados. |
| Vacunas | Fecha retrospectiva válida, edición y retirada por identidad. Se elimina la predicción de siguiente vacuna basada en una lista fija y el etiquetado de opcional/sistemática. Los nombres orientativos sirven para escribir un registro; no se presenta un calendario clínico. |
| Notas para el pediatra | Formulario compartido con botón de guardar accesible, edición, búsqueda y notas fijadas. Se mantienen fuera de la historia para compartir. |
| Posición de la cabeza | Registro de observaciones, sin recomendaciones de lado basadas en conteos. Registros anteriores identificados como tales, sin reinterpretarlos como observaciones nuevas. Referencia sobre sueño boca arriba y enlace oficial. |
| Mis avisos | Herramienta antes oculta y parcialmente simulada, ahora accesible. Permiso solicitado al programar, repetición diaria real o fecha concreta; registro local solo después de programar, rollback si falla la persistencia y consulta de pendientes en Android. Navegador informa de la disponibilidad nativa. Lógica probada con API simulada; pendiente prueba física. |
| Disruptores endocrinos | Escáner retirado. Guía breve con apartados desplegables, enlaces ECHA/EFSA y acceso a notas. Sin cámara, semáforos de productos ni evaluaciones ficticias. Retirada del escáner verificada visualmente. |
| Rincón de Mamá | Objetivo de agua personalizable y resumen sin variables sin sustituir. Registros de ánimo correspondientes a los últimos siete días. Los datos heredados de agua/ánimo/descanso se conservan y entran en la copia de seguridad, incluso antes de abrir la herramienta. |

## Datos y experiencia común

- Perfil identificado en cada herramienta y selector común cuando hay varios bebés. El cambio de perfil reinicia el formulario para evitar mezclar datos.
- Formularios compartidos con contenido desplazable, pie de guardado visible y adaptación a la altura disponible. Comprobado en una ventana de 390 × 520: el botón de guardar queda dentro de la pantalla.
- Contraste y tamaño de controles mejorados; las acciones de retirada dejan de depender del ratón por encima del registro.
- Las herramientas con registros muestran guardando/guardado/error tras esperar a la persistencia. Los nuevos formularios impiden duplicados por doble pulsación o reintento después de un fallo.
- Las retiradas de registros utilizan la recuperación existente en Ajustes. Eliminar un aviso cancela su programación; no es un registro del bebé.
- Las citas, notas médicas, medicación y datos personales de la madre no se incluyen en el PDF mensual. Solo se incluyen recuerdos, hitos, palabras, medidas y dientes asignados al bebé seleccionado.
- No se inventan medidas de meses sin datos ni se arrastran las de un mes anterior. Los meses se calculan desde el día de nacimiento, incluido el 29, 30 o 31.
- Los PDF se preparan página por página; se libera cada lienzo y se limita el tamaño antes de enviarlo al guardado nativo existente.

## Validación

- 91 pruebas automáticas aprobadas y comprobación de tipos sin errores.
- Incluyen migración de las 20 herramientas, aislamiento entre perfiles, fin de mes/año bisiesto, fechas inválidas/futuras, títulos históricos, datos mensuales reales, cronómetros tras suspensión/pausa, reintentos sin duplicados, PDF multipágina y offsets binarios, escape/plegado Unicode de ICS, copias con datos maternos antiguos, permisos y rollback de avisos.
- Apertura de las 20 herramientas a 390 × 844, sin alertas ni desbordamiento horizontal en esas pantallas. Esta es una revisión de apertura, no una prueba exhaustiva de todas las combinaciones de cada formulario.
- Flujos reales en navegador: crear perfiles ficticios, hito, palabra, medidas, recuerdo largo, exportar historia, iniciar/salir/volver/pausar/guardar lactancia, cantidad/lado/tiempo de extracción, cita futura, checklist, ICS y diente. Cambio entre dos perfiles comprobado: el segundo no hereda recuerdos del primero y al regresar se recupera la historia correcta. Recarga final con datos conservados y sin nuevos errores de consola.
- Ejemplo PDF: `output/pdf/nanapp-historia-mes-a-mes-ejemplo.pdf`, tres páginas, exportado desde la app con datos ficticios y revisado mediante renderizado. Incluye un recuerdo deliberadamente largo para comprobar la continuación. Captura: `output/pdf/nanapp-historia-pantalla.png`.
- Unos errores transitorios de contexto aparecieron durante la recarga en caliente inicial del servidor de desarrollo. No reaparecieron después de una recarga completa ni en los flujos de revisión.

## Límites y siguiente validación técnica

No se ha compilado ni instalado una nueva versión, siguiendo la instrucción del usuario. La entrega de avisos, la vuelta desde el selector de archivos, las barras de Android y el teclado real necesitan la siguiente comprobación en Pixel cuando se autorice compilar. El soporte nativo de archivos se ha ampliado para admitir `text/calendar`; no se ha ejecutado el compilador Java.

Esta revisión corrige usos y mensajes concretos; no equivale a una revisión clínica completa de todos los contenidos heredados de la app. Tampoco incorpora requisitos de Play Console ni pruebas de usuarios, excluidos por el usuario.

## Fuentes de los textos informativos corregidos

- NICHD, Safe to Sleep: https://safetosleep.nichd.nih.gov/reduce-risk/back-sleeping
- ECHA, Endocrine disruptors: https://echa.europa.eu/hot-topics/endocrine-disruptors
- EFSA, Endocrine disruptors: https://www.efsa.europa.eu/en/topics/endocrine-disruptors

## Ajuste posterior: fondo a pantalla completa

Se corrige el encogimiento global producido por `viewport-fit=contain`. La app usa `cover`, con la pista inicial correspondiente de SystemBars, y mantiene los fondos hasta los bordes. Los espacios de la hora, cámara y navegación se aplican a cabeceras, botones y formularios. Se usan tanto los valores de entorno del navegador como las variables de respaldo de Capacitor, sin sumarlos dos veces. También se protegen las ventanas de Ajustes, recuerdos, academia y encuadre de fotos al recuperar la superficie completa.

Validación en desarrollo con barras simuladas: fondo y cabecera de herramienta comienzan en y=0, la superficie ocupa 390 × 844 y el botón de volver queda por debajo de los 32 px reservados para la hora. Guardar permanece visible a 390 × 520 y 844 × 390; en horizontal se respeta el lateral de la cámara. Ajustes permanece dentro del espacio utilizable en ambas orientaciones. Comprobación de tipos y revisión de diferencias aprobadas. No se genera otra APK en este ajuste; la comprobación física en Pixel queda para la siguiente compilación solicitada.
