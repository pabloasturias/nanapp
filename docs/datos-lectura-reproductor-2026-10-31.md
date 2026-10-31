# Tus datos, lectura y reproductor · 31 de octubre de 2026

Cambios de desarrollo. No se ha generado APK ni sincronizado el proyecto Android.

## Tus datos

Nuevo acceso desde Ajustes con resumen de perfiles, anotaciones y sesiones de sonido, explicación del almacenamiento local y de lo que ocurre al exportar o compartir archivos. Diferencia entre quitar un perfil, retirar una anotación y borrar todos los datos.

La copia cifrada y la recuperación de anotaciones retiradas se reúnen en esta pantalla. El borrado completo requiere marcar una casilla y escribir BORRAR; el botón permanece deshabilitado hasta completar ambas acciones. No se han borrado datos reales durante la verificación visual.

El proceso detiene el sonido, vacía el historial nativo, cancela los avisos programados de Nanapp, borra los temporales privados de exportación y elimina los almacenes y ajustes locales, incluida la confirmación de lectura del aviso. Los archivos exportados, compartidos y las copias anteriores de Android quedan fuera de su alcance y así se explica.

Una marca de borrado pendiente tiene prioridad sobre cualquier recuperación anterior. Si hay un fallo o cierre, se reintenta al iniciar antes de montar la app. Durante el borrado las escrituras y los nuevos inicios de reproducción se bloquean para impedir que componentes todavía abiertos vuelvan a guardar información antigua. La marca no se exporta en una copia familiar.

## Recordatorio de copia

- Predeterminado: cada 30 días desde que aparecen datos personales o desde la última copia creada.
- Opciones: cada semana, cada 30 días, cada 3 meses o desactivado.
- Aparece dentro de Nanapp al utilizarla, si hay datos y cambios respecto a la última copia; no programa notificaciones del sistema ni envía archivos.
- Se oculta durante la reproducción y mientras se usan otras ventanas. Puede posponerse una semana.
- La creación confirmada del archivo actualiza su fecha y la referencia local de cambios. Cancelar el guardado no lo hace.
- La app no puede comprobar que posteriormente se conserve el archivo ni su contraseña; se informa de ello.
- Las fechas y posposiciones del recordatorio son locales a esta instalación y no se importan desde otra familia/dispositivo.

Se ha corregido el rechazo del tipo `application/octet-stream` en el selector nativo: es el formato que ya utilizaban las copias cifradas. El límite de transferencia se ajusta a 32 MiB para admitir la envoltura cifrada de las copias válidas de hasta 20 MB. Se mantienen los bloques pequeños y la escritura en segundo plano para no volver a introducir archivos grandes en el estado de la actividad Android.

## Lectura

Se aumentan los textos secundarios y su contraste, se ofrecen tres tamaños en Ajustes y se permite desplazar toda la pantalla de sonido cuando el espacio o el tamaño de texto lo requiere. La barra inferior conserva los cuatro accesos y admite el ajuste de sus etiquetas. El WebView toma también el tamaño de texto del sistema Android; este último punto requiere comprobarse en el dispositivo tras compilar.

## Reproductor del sistema

La portada de notificación y pantalla bloqueada usa `public/media-artwork-flat-v3.png`: una ilustración de formas limpias, azul marino y melocotón, siguiendo el estilo de `public/app_logo.png`. El icono original sirve como alternativa de carga. Se retiran las portadas pictóricas de esta ruta. El reproductor dentro de la app recupera su degradado azul original, sin imagen de fondo.

La portada se generó con la herramienta integrada de imágenes, en modo generación con `public/app_logo.png` como referencia de estilo. Instrucción: bebé simbólico dormido en una luna creciente, estrellas discretas, siluetas curvas y rellenos lisos azul marino/melocotón; sin pintura, textura, paisaje, texto, marco ni márgenes blancos. El icono de la aplicación no se modifica.

El reproductor nativo recibe título del sonido, estado y tiempo aproximado restante del temporizador, portada limitada a 512 × 512 y acceso para volver a la app. No incluye nombres, fotografías ni datos del bebé en la pantalla bloqueada.

Se añaden anterior/siguiente siguiendo el orden de las nanas activas, además de reproducción/pausa y una acción para apagar en 15 minutos. Cambiar de sonido durante una pausa mantiene la pausa; el cambio conserva el tiempo restante y separa correctamente las sesiones del historial. La acción de temporizador no inicia el audio. No se muestra una duración ficticia de 24 segundos para sonidos que se reproducen en bucle.

La presentación final de la tarjeta, sus colores y qué acciones se ven dependen de Android y del fabricante. Se usan los controles del sistema, sin prometer que una maqueta de diseño sea una captura del Pixel.

Referencia: [Android Developers · Controles multimedia y MediaCompat](https://developer.android.com/media/implement/surfaces/mobile#compat).

## Verificación

Pruebas automatizadas: intervalos, desactivación, posposición, cambios de contenido (incluidos emojis), exclusión de marcas internas de las copias, limpieza de ambos almacenes, fallos de borrado y continuación al iniciar, bloqueo de escrituras/reproducción y cancelación de avisos nativos simulados. Las comprobaciones de las conexiones Java son estáticas; no sustituyen ejecutar una APK.

Revisión visual: primer uso, Tus datos, persistencia de frecuencia, creación real de una copia cifrada de una sesión local vacía, confirmación de borrado sin ejecutarlo, tamaños Normal y Más grande y vista estrecha de 320 × 640 sin desbordamiento horizontal. Las capturas están en `output/ui/`.

Pendiente cuando se autorice compilar: probar la notificación, la pantalla bloqueada, los cambios de nana con la app en segundo plano, el temporizador, la letra de Android y el borrado nativo completo en un dispositivo de prueba con datos prescindibles.

Resultado de esta revisión: 123 pruebas automatizadas superadas y comprobación de tipos sin errores.
