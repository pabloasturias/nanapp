# Widget, voces propias y Hoy

1 de noviembre de 2026. Petición del usuario: implementar las propuestas 1, 4 y 6; Hoy dentro de Herramientas, apagado por defecto y con un interruptor sencillo. Se mantiene la instrucción de no compilar Android hasta nueva indicación.

## Widget Android

- Widget nativo de pantalla de inicio con nombre de la nana, estado, duración restante, escuchar/pausar y ajuste a 15 minutos. Apariencia azul oscuro y crema de Nanapp, redimensionable.
- Botón «Añadir widget» en Sonidos cuando la app se ejecuta en Android. Usa el selector del sistema si está disponible y explica cómo encontrarlo manualmente si el launcher no lo admite.
- Guarda en el dispositivo la selección, volumen, duración, cola de sonidos y perfil asociados al reproductor. Respeta su volumen y el aviso inicial. No inicia sonidos al añadir o actualizar el widget.
- La interacción explícita del usuario inicia el servicio multimedia existente. El nombre de perfil no se expone automáticamente en el widget. Al tocar el título se abre Sonidos.
- El temporizador sigue en Android al suspenderse la interfaz. Las voces propias utilizan el mismo servicio, controles de notificación, pausa, volumen, historial y temporizador.

## Tu voz, su nana

- Acceso desde Sonidos. Grabar una canción, palabras o un shhh; escuchar una vista previa, nombrar y guardar. Hasta tres voces de 60 segundos, con un límite de 500 KB por grabación para mantener manejables el almacenamiento y las copias.
- Micrófono solicitado al pulsar Grabar. Grabación nativa con MediaRecorder en Android; captura equivalente para la vista web. Se detiene al terminar, llegar al límite o salir de la app. No se graba en segundo plano.
- Las voces se guardan localmente como datos de audio con su nombre y duración. El archivo nativo preparado para reproducirlas reside en el espacio privado excluido de la copia del sistema; se reconstruye desde la biblioteca cuando hace falta.
- La reproducción de las voces guardadas se repite con los controles normales del reproductor. La vista previa reproduce una sola vez. Al empezar una grabación se detiene inmediatamente la nana, incluidos los fundidos pendientes, para evitar grabar el propio sonido de Nanapp.
- Identidad estable para reintentar un guardado sin duplicarlo. No se sobrescribe una biblioteca ilegible. Retirada de voces con confirmación dentro de la app. Retirar una voz que no se está reproduciendo no detiene otra nana.
- Voces incluidas en las copias cifradas, validación al importar, recordatorio de copia y borrado completo. Tus datos y la vista previa de restauración indican las voces guardadas. Restaurar limpia la grabación temporal y el archivo preparado, evitando reproducir una voz de la familia anterior desde el widget.
- No se añade servidor, cuenta, subida automática ni envío de audio. Las copias exportadas o del sistema siguen dependiendo de las decisiones de la familia y de Android, como ya explica Tus datos.

## Hoy, opcional en Herramientas

- Interruptor visible al entrar, fuera de los filtros. Ausencia de preferencia equivale a apagado; las herramientas existentes continúan activas según su configuración anterior. «Activar todas» no activa Hoy.
- Reúne lactancia, biberones, pañales, sueño y sesiones de nanas ya registrados. Se filtran el perfil elegido, la fecha local y los datos futuros; los registros sin asignar y los de otros bebés no se mezclan.
- Los periodos que cruzan medianoche se recortan a hoy. Se muestran solo datos registrados, sin inferir suficiencia alimentaria ni conclusiones de salud.
- Cada fila abre su herramienta; las nanas llevan a Sonidos. El biberón abierto desde Hoy muestra su historial. La preferencia se guarda en el dispositivo y en la copia; ocultar Hoy no borra datos.

## Validación y límites

- Comprobación TypeScript sin errores.
- 150 pruebas automatizadas superadas. Cobertura nueva: Hoy apagado de inicio, aislamiento por bebé y fecha, recorte de medianoche, validación y copia de voces, reintentos sin duplicados, permisos de micrófono denegados, cancelación durante la solicitud de permiso, cierre del micrófono, límite de duración, callbacks tardíos, cambio de voz, bloqueo por aviso inicial/borrado y cancelación de un inicio de reproducción pendiente.
- Pruebas de micrófono con dobles y datos sintéticos. No se activó el micrófono real del usuario. Los dobles no demuestran el funcionamiento del hardware Android.
- Arranque limpio con la versión final: apertura/cierre de voces y entrada a Herramientas con Hoy apagado, sin errores de consola.
- XML del manifiesto y recursos del widget leído correctamente; identificadores de vistas comprobados. La revisión de estructura de las fuentes Java no sustituye una compilación.
- Revisión visual local a 390 × 844: interruptor inicialmente apagado, activación, preferencia tras recarga, toma ficticia de 120 ml en «Perfil de prueba», aparición en Hoy y pantalla de voces. Ningún registro de prueba representa un bebé real. Al terminar se deja Hoy apagado en esa vista de prueba.
- Capturas en `output/ui/nanapp-hoy-2026-11-01.png` y `output/ui/nanapp-tu-voz-2026-11-01.png`. Salida de pruebas en `output/validation/widget-voz-hoy-2026-11-01.txt`.
- En la validación inicial no se compiló Android. Tras la petición posterior del usuario, se completó la compilación nativa descrita a continuación. Pendiente en el Pixel: permiso de micrófono, grabación/reproducción con hardware, bloqueo y retorno a la app, instalación/redimensión/controles del widget, servicio multimedia y temporizador.

## APK de pruebas solicitada posteriormente

- Generada `output/android/Nanapp-2026-11-01.apk` (59.536.966 bytes), Android 1.0, código 1, paquete `com.pabloasturias.nanapp`, mínimo API 24 y objetivo API 36. Versión debug para revisión en el teléfono; no enviada a Google Play.
- TypeScript y las 150 pruebas superadas de nuevo. Compilación Vite, sincronización Capacitor y `assembleDebug` completadas sin errores. Registros en `output/validation/pre-apk-2026-11-01.txt`, `apk-web-build-2026-11-01.txt`, `apk-sync-2026-11-01.txt` y `apk-android-build-2026-11-01.txt`.
- Firma APK verificada con apksigner. Coincide con la APK conservada del 23 de octubre; no es necesario desinstalar esa versión para actualizarla. No se ha instalado en ningún dispositivo durante esta sesión.
- Comprobados dentro de la APK el archivo JavaScript recién generado y los recursos del widget. Avisos no bloqueantes de tamaño del paquete web y de APIs/opciones Gradle obsoletas.
- SHA-256: `521190DE5035A26EB7BC7358CD7407FD705509C1660F9B36E0986371A832776F`.

Referencias técnicas oficiales consultadas: [MediaRecorder](https://developer.android.com/media/platform/mediarecorder), [widgets](https://developer.android.com/develop/ui/views/appwidgets/overview), [interacciones y actualizaciones](https://developer.android.com/develop/ui/views/appwidgets/advanced). No se han añadido dependencias.
