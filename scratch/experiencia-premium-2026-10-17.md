# Nanapp: una experiencia premium alrededor de la nana

La prioridad es que poner una nana resulte inmediato, agradable y fiable. Los recuerdos y las herramientas acompañan esa experiencia. Más funciones por sí solas no consiguen ese resultado.

## Entrega actual: el recuerdo

- Vista previa primero, personalización desplegable y guardado siempre visible. Se puede obtener un recuerdo con los ajustes iniciales sin completar un formulario.
- Postal editorial crema, azul tinta y oro suave; luna, estrellas, textura discreta y motivos botánicos. Se mantiene la lámina de estadísticas con horarios y crecimiento.
- Publicación PNG 1080×1350 o historia PNG 1080×1920; PDF con la misma proporción del diseño seleccionado.
- Cinco dedicatorias originales, edición libre y opción sin frase. El texto largo ajusta sus líneas para no invadir el pie.
- Foto JPG, PNG o WebP opcional, hasta 20 MB; encuadre superior, central o inferior. Se prepara localmente, se limita a 1600 píxeles y se recodifica a JPEG sin metadatos del archivo original. No se persiste ni se sube a un servidor.
- Signo, elemento y deseo poético opcionales según fechas tradicionales aproximadas del zodiaco occidental. No se calculan carta astral, predicciones ni rasgos de personalidad. Los días de cambio de signo no se resuelven astronómicamente sin hora de nacimiento.
- Nombre, nacimiento y datos de escucha configurables. La fecha de nacimiento está desactivada inicialmente; el periodo de escucha en la postal se expresa por meses.

## Siguiente orden propuesto

1. **Inicio centrado en escuchar.** Una acción principal evidente, favorita accesible y temporizador comprensible. Reducir el peso de accesos secundarios. La primera apertura debe permitir escuchar sin obligar a crear un perfil.
2. **Una reproducción coherente en toda la app.** La misma información sobre nana, pausa y tiempo restante en inicio, navegación y notificación. Retomar desde donde se dejó y entender siempre qué está sonando. Verificarlo también en Android real.
3. **Biblioteca de sonido cuidada.** Revisar nivel, calidad y continuidad de cada pista; facilitar encontrar y ordenar favoritas. Cualquier transición o mezcla necesita comprobar que no introduce cortes ni cambios de volumen bruscos.
4. **Una sola dirección visual.** Afinar jerarquía, espacios, iconos, tipografía, estados pulsados y movimiento discreto. Revisar pantallas pequeñas, textos grandes y reducción de movimiento. Evitar adornos y animaciones que dificulten una acción cotidiana.
5. **Herramientas que respeten el contexto.** Entrar con el bebé correcto, registrar algo en pocos pasos, corregirlo con facilidad y recibir confirmaciones claras. Completar la edición de las herramientas que todavía no la tienen.
6. **Recuerdos con intención.** Afinar esta primera postal con la experiencia de uso; después valorar hitos o una colección de recuerdos. No introducir recompensas, comparaciones ni rachas que conviertan la crianza en una competición.

No se añaden cuentas, base de datos remota ni tareas de publicación. Este orden es una propuesta para el siguiente trabajo; no significa que los seis puntos ya estén implementados.

## Verificación de esta entrega

- 48 pruebas automáticas superadas; comprobación de tipos completada. Se cubren también los cambios de signo, año bisiesto, fechas locales, aislamiento por bebé, opciones de privacidad, imágenes externas rechazadas y proporciones PDF.
- Interfaz de producción construida, recursos sincronizados con Capacitor y APK Android de desarrollo compilado correctamente.
- Comprobación de interfaz a 390×844, sin desbordamiento horizontal. Al abrir se ve la postal; personalización desplegable y botones de guardado disponibles. La vista cambia al elegir historia, dedicatoria y lámina de estadísticas.
- Selección de una ilustración ficticia desde el selector de archivos, cambio de encuadre y retirada de foto comprobados. Nombre, fecha y signo se ocultan en el contenido de la vista previa al desmarcarlos.
- Exportación desde la interfaz: PNG de historia 1080×1920 y PDF de una página de 432×768 puntos, con foto de prueba incorporada. Guardado desde el nuevo pie fijo verificado; sin errores nuevos de consola tras recargar.
- PDF de muestra renderizado e inspeccionado; revisión adicional de textos largos, postal sin datos e imagen de prueba. Las muestras usan nombres y datos ficticios.
- El selector de fotos y el guardado nativos en un teléfono Android quedan pendientes de comprobación directa. Compilar Android y probar la interfaz local no sustituye esa comprobación.

## Referencia del detalle del zodiaco

Calendario convencional consultado: https://www.astrogit.com/blog/zodiac-sign-dates . Es un adorno personalizable del recuerdo, no una fuente para decisiones sobre el bebé.
