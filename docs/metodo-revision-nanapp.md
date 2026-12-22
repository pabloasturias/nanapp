# Método de revisión de Nanapp

24 de noviembre de 2026. Finalidad: reducir omisiones y comprobar qué se ha revisado, sin prometer encontrar todos los errores.

## 1. Fijar la versión

Registrar proyecto real, HEAD, cambios sin commit y hash de fuentes. No confundir carpeta vacía, código actual y APK anterior. Conservar manifiesto en output/validation/huella-fuentes-auditoria-2026-11-24.json. Una modificación invalida las comprobaciones afectadas y sus dependencias. Informes antiguos son históricos; el pool es la lista viva.

## 2. Inventario y cobertura visible

Inventariar las 20 herramientas y los flujos globales: sonidos/voz/nativo, perfiles/ajustes, datos/copias, Academia, Descubrir y recuerdos/exportaciones. Para cada uno identificar entradas, salidas, destinatario del dato y efectos en Android. La matriz contiene doce escenarios S01–S12. Distinguir planificado, recorrido de código, reproducción y teléfono. Una celda pendiente no significa revisada sin fallo.

## 3. Contratos que deben cumplirse

- Bebé seleccionado visible = destinatario de escritura, incluso mientras cambia el perfil.
- No presentar como confirmado un guardado, volumen, silencio o aviso que Android no haya aceptado.
- El contador acompaña reproducción aceptada y conserva un criterio entre todas las superficies.
- Un resumen conserva unidad, tiempo, fecha y método; desconocido no se convierte en conocido.
- Un periodo incluye todos sus intervalos, también medianoche y cambios horarios.
- Sin anotaciones no significa sin síntomas ni valoración de salud.
- Un efecto nativo y su fila local pueden reconciliarse después de una interrupción.
- Cerrar, fondo, Atrás, Escape y navegación externa respetan edición y guardado pendiente.
- Se puede entrar, usar y salir de los controles con teclado/lector sin activar el fondo.
- Un error conserva recuperación/reintento y no elimina información anterior para ocultarlo.

## 4. Revisar estados y transiciones

Usar los doce escenarios de la matriz: ninguno/uno/muchos datos, varios perfiles, datos antiguos, cero/desconocido, extremos temporales, envío lento/rechazo/respuestas fuera de orden, doble toque, permisos tardíos, cerrar/suspender antes y después de cada espera, exportar/cancelar/volver. Cubrir combinaciones por pares y extremos de mayor impacto. No afirmar haber ejecutado todo el producto cartesiano.

## 5. Tres perspectivas y contraste central

Técnico: persistencia, audio, avisos y efectos nativos. Desarrollo temprano: significado de los datos, edad/etapa y fuentes primarias en afirmaciones sanitarias. Diseño: jerarquía, tacto/teclado, foco, texto grande y errores. El revisor central comprueba el camino completo, incluidos portales, claves que remontan y cambios de perfil asíncronos. Un fragmento aislado puede dar una falsa alarma. Usar funciones/componentes reales y simular solo la frontera externa necesaria.

## 6. Fallos deliberados con límites explícitos

Rechazar la escritura nativa, retrasar permisos/perfil, invertir respuestas y simular interrupción después de un efecto nativo. Registrar entrada, evento, esperado y observado. Un adaptador prueba una incoherencia lógica, no su frecuencia en un teléfono. No confundir porcentaje con decibelios o daño. Restauraciones y borrados se prueban con datos ficticios, nunca con los familiares reales.

## 7. Pool único y deduplicado

Cada ficha tiene ID estable NAN, origen, tipo, estado, prioridad, severidad cuando procede, evidencia, escenario, criterio de aceptación y regresión. Ampliar una causa con sus manifestaciones en lugar de duplicarla. Separar error, riesgo condicionado, incoherencia, hipótesis visual, decisión de producto y mejora. Conservar descartes. No reabrir correcciones antiguas por coincidencias de palabras ni tratar cada aviso de lint como un bug.

Alta: control central de sonido, coherencia del perfil/medidas y fiabilidad de avisos. Media: exactitud de resúmenes, recuperación, navegación y accesibilidad. Baja: coherencia editorial y metadatos. Prioridad de trabajo y gravedad no son lo mismo; las condiciones y la certeza siempre quedan visibles. NAN-018 es P1 por destino de escritura distinto al perfil resaltado en el escenario reproducido. No se ha demostrado daño clínico.

## 8. Cierre con evidencia

Propuesto/abierto → corrección aplicada → regresión del escenario → comprobación de rutas relacionadas → dispositivo cuando proceda → verificado. Ahora no hay correcciones aplicadas en este pool. No cerrar por compilar, por lectura favorable o por el número total de tests. Una hipótesis puede acabar descartada conservando motivo; una decisión se fija antes de cambiar semántica. Los estados e IDs se actualizan en el JSON vivo, sin regenerarlo y borrar historial.

## 9. Antes de validar una nueva APK

Regresiones nuevas pasan; TypeScript y pruebas pertinentes pasan; compilan las variantes afectadas y lint no introduce errores; archivos/firma corresponden a lo probado. Después Pixel: actualización conservando datos, imagen/PDF con luna y foto, grabación, permisos, bloqueo, llamadas/Bluetooth, apagado real, widget, copias ficticias, lector/texto grande y batería. Un control no ejecutado sigue pendiente aunque la compilación pase. Esta tarea no publica ni compila nada.

## Resultado y huecos de esta segunda pasada

Pool: 28 entradas, 17 anteriores y 11 añadidas; incluye seis propuestas de mejora, una hipótesis de disposición y una decisión de producto. No son 28 bugs físicos. Los fallos condicionados se identifican como tales. Hay seis descartes/duplicados registrados y nueve controles físicos pendientes.

La matriz enumera las 20 herramientas, pero no afirma haber ejecutado las 240 combinaciones con S01–S12. En varias herramientas solo se ha contrastado la capa compartida y la revisión de código: sus otros escenarios quedan pendientes. Las 191 pruebas y TypeScript de la primera pasada de hoy son la línea base; no se repitieron sin cambio de código. La revisión de cada producto y cada valor de las tablas no es exhaustiva. Las pruebas clínicas humanas y la validación física siguen fuera de esta pasada.

## Puerta de interfaz añadida el 6 de diciembre de 2026

Antes de dar por revisados formularios o menús, ejecutar npm run check: tipos, lógica y navegador real con teclado/viewport simulado. Comprobar rectángulo visible, contenedor recortador, texto/selección conservados, fuente grande y resultado final del historial tras la pulsación real. Ver tests/mobile-ui.cjs y la auditoría de6dic. No usar overflow o un contador de tests como prueba de visibilidad. El fieldset con scroll inoperante y el doble movimiento push/back demostraron ese hueco.

AGENTS.md registra esta regla para futuras revisiones. Pasar el navegador no cierra el control de IME/TalkBack en el Pixel. Si la herramienta o el navegador faltan, se registra pendiente; no se cambia a aprobado. El pool sigue siendo una lista con estados, no un listado de todo resuelto.

Resultado conjunto 6 de diciembre: npm run check pasó (196 pruebas y 34 comprobaciones de campos en nueve formularios). test:mobile-ui se ejecuta sobre preview de producción, no el servidor con recarga de desarrollo. Sigue pendiente Pixel/IME.
