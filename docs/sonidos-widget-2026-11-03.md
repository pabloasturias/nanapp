# Sonidos y widget compacto

Petición del 3 de noviembre de 2026: dar más espacio a las nanas, integrar la voz en la cuadrícula, reducir el acceso al widget y simplificar el widget Android.

## Cambios

- Eliminadas las filas independientes de la configuración personal, la voz y el widget encima de las nanas. El acceso Android al widget es ahora un icono con área táctil de 44 px junto a Su recuerdo.
- Favoritos sustituye a la presentación anterior. Editar abre la selección y orden de nanas, con el mismo almacenamiento y las mismas preferencias. La configuración por bebé se conserva; la estrella permite guardar nana, volumen y duración sin ocupar otra fila.
- Tu voz, su nana utiliza una tarjeta de la misma cuadrícula. Abre la biblioteca existente para escuchar o grabar; no solicita el micrófono al tocar la tarjeta. Las grabaciones guardadas se conservan.
- Tarjetas de al menos 88 px y texto de 15 px en la vista normal. El reproductor conserva el título, el botón principal, el volumen, el temporizador y las indicaciones de cuidado. Las duraciones rápidas se abren desde el reloj y se cierran al elegir una duración.
- Widget con objetivo de 2 × 1 casillas, altura mínima de 56 dp, ajustable horizontalmente. Tamaño efectivo sujeto a la cuadrícula del launcher. Dos controles independientes con iconos y etiquetas accesibles: reproducir y pausar. Ya no ocupa espacio un botón de quince minutos; se conserva el temporizador configurado en la app.
- Reproducir cuando ya está sonando no pausa ni reinicia la nana ni el temporizador. Pausar utiliza un receptor explícito que no arranca un servicio nuevo ni reproduce sonido. Se mantienen las acciones antiguas para widgets ya colocados. La actualización de tamaño refresca sus vistas.
- El inicio desde el widget atiende la obligación de promover el servicio antes de salir de una petición de primer plano; conserva la comprobación del aviso de uso y la disponibilidad de voces.

## Verificación

- 150 pruebas automatizadas superadas; salida en `output/validation/sonidos-widget-2026-11-03.txt`. TypeScript sin errores.
- XML de diseño, proveedor y botones leído correctamente, con todas las referencias `R.id.widget_*` presentes.
- Revisión a 390 × 844 y 320 × 740 sin desbordamiento horizontal. A 390 × 844: reproductor de unos 313 px y biblioteca de unos 326 px; dos filas completas y buena parte de la tercera. Tarjeta de voz de 88 px al final de la cuadrícula.
- Cambio real del temporizador a treinta minutos y cierre del desplegable; edición de favoritos; desplazamiento hasta la tarjeta de voz y apertura/cierre de su biblioteca. No se grabó audio ni se activó el micrófono.
- Arranque limpio sin errores de consola. Captura: `output/ui/sonidos-favoritos-2026-11-03.jpg`.
- No se ha sincronizado Capacitor, ejecutado Gradle ni generado otra APK. La APK del 1 de noviembre no contiene estos cambios. El nuevo tamaño y los botones del widget siguen pendientes de compilación y prueba en el Pixel.

Referencias de implementación: [tamaños de widgets Android](https://developer.android.com/develop/ui/views/appwidgets/layouts), [PendingIntent de primer plano](https://developer.android.com/reference/android/app/PendingIntent).
