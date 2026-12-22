# Experiencia de Nanapp: revisión del 23 de noviembre de 2026

Proyecto: C:/Users/Pablo/Desktop/nanapp. No se ha movido ni copiado el proyecto. Se conservan los cambios anteriores de la auditoría.

## Escuchar y guardar ajustes

La tarjeta «Tu voz, su nana» reproduce o pausa la voz elegida sin abrir un diálogo. El lápiz abre por separado la biblioteca de voces. Sin una voz guardada, la tarjeta sigue abriendo la grabación. Los dos botones son hermanos, sin botones anidados.

«Guardar ajustes» recuerda la nana, el volumen y la duración del bebé. Su estrella se rellena cuando los controles coinciden con lo guardado; la selección de sonidos visibles sigue en «Favoritos > Editar». El guardado espera confirmación del almacenamiento nativo. Si falla, intenta recuperar el valor anterior o la ausencia de configuración y comunica el resultado sin afirmar un éxito no confirmado.

## Primer uso y controles

El perfil se presenta como opcional. Después del aviso obligatorio se puede escuchar directamente, sin introducir datos. El reproductor explica este primer paso cuando no hay perfil ni una sesión seleccionada. No se añade seguimiento ni una nueva preferencia persistente de bienvenida.

Los controles del temporizador y de orden tienen una superficie de 48 unidades CSS. En el selector de favoritos, las acciones ocupan una fila propia para conservar legibilidad. Los controles comunes de formularios tienen una altura mínima de 48. La cabecera de favoritos puede cambiar de línea con texto grande; las acciones de exportación pueden acomodar iconos y texto. Se conserva el fondo de borde a borde y los márgenes interiores de seguridad de Android.

## Recuerdos

El formato Publicación / Historia está disponible junto a la vista previa, sin entrar en opciones avanzadas. El bebé y el periodo quedan visibles. Las opciones secundarias permanecen plegadas.

Las estadísticas sin escucha registrada muestran un mensaje de inicio en lugar de un eje horario vacío o un falso ganador. La historia mensual exporta únicamente las medidas existentes y centra las tarjetas cuando hay una o dos. Los meses sin eventos tienen una dedicatoria, sin inventar medidas, hitos ni actividad. Se mantienen el diseño de luna, los tonos crema y la atribución al bebé y periodo correctos.

Se han generado cinco ejemplos con datos ficticios y revisado sus imágenes: postal, historia para Instagram, estadísticas sin datos e historia mensual con y sin eventos. También se han usado los codificadores reales de Nanapp para generar PDF de ejemplo y se ha inspeccionado su renderizado con Poppler. Esta revisión no reproduce el guardado en Android ni garantiza la misma tipografía en cada WebView.

## Verificación y límites

Las 191 pruebas automáticas existentes y nuevas pasaron. Después de los últimos ajustes de presentación y medidas, pasaron de nuevo las 78 pruebas de datos, herramientas y experiencia premium. TypeScript pasó con las comprobaciones de código sin uso activadas; git diff --check pasó.

La compilación web y la sincronización Android se han actualizado. El primer intento compiló la APK debug; se interrumpió la comprobación optimizada por consumo excesivo de recursos y se repitió con un solo trabajador. La compilación final assembleDebug, lintDebug y assembleRelease terminó correctamente. El análisis completo detectó inicialmente tres errores: el registro de receptores y dos tintes del widget. Se corrigieron mediante ContextCompat con RECEIVER_NOT_EXPORTED y vectores específicos para el widget, manteniendo los iconos de notificación. Se ordenaron también las declaraciones del manifiesto. Tras los cambios pasaron de nuevo las diez pruebas de auditoría nativa y exportación. El análisis final da 0 errores y 40 avisos; no se han ocultado ni desactivado. Incluyen recursos de arranque heredados, atributos exclusivos de Android reciente, versiones nuevas disponibles, iconos temáticos, textos del widget y bloqueo de CPU sin vencimiento. El consumo durante reproducción continua queda dentro de la comprobación física pendiente.

La automatización visual del navegador se interrumpió por no poder verificar su dirección con suficiente certeza. No se ha completado una prueba interactiva de la aplicación en el navegador en esta revisión. No hay teléfono conectado según adb devices.

Pendiente de comprobación física en el Pixel: actualización conservando registros, reproducción con pantalla bloqueada, interrupciones por llamadas, conexión y desconexión Bluetooth, temporizador con la aplicación suspendida, play/pausa del widget, edición y escucha de voz y guardar/compartir imagen y PDF (con y sin foto). No se ha publicado ni firmado una versión de producción para Google Play.

## APK de revisión

Archivo: output/android/Nanapp-2026-11-23.apk (59.539.147 bytes). Firma APK v2 válida y certificado idéntico al de la APK del 1 de noviembre. Paquete com.pabloasturias.nanapp; Android mínimo 24 y objetivo 36; micrófono opcional. Los 156 archivos web se contrastaron por contenido con dist y las tres ilustraciones antiguas retiradas no se incluyen. La variante release también compila, sin firma de producción; se entrega la APK debug instalable para revisión.

SHA-256: 7D72780154E9DAD5141F4083C70DA8775F7ED3911B617206BB904C2667DD6082
