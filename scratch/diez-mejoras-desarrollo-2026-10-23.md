# Nanapp: desarrollo y corrección del guardado · 23 de octubre de 2026

Esta tanda continúa el desarrollo Android sobre `15fcbaf`. Los cambios están en el proyecto. No se ha ejecutado una compilación de producción, sincronización de Capacitor ni generación de APK: Pablo pidió esperar a que diga «compila».

## Cierre al guardar la imagen

El usuario confirmó que Nanapp se cerró después de elegir carpeta y pulsar Guardar, usando la ilustración de la luna, sin fotografía.

El recorrido anterior retenía el archivo entero en base64 en la llamada que abría el selector. El código de Capacitor instalado (`Plugin.saveInstanceState` y `Bridge.saveInstanceState`) incorpora los argumentos de esa llamada al estado de la actividad. También se creaban un lienzo de 2160 píxeles y otro de 1080 para exportar un PNG. Son riesgos concretos de exceso de estado y memoria; sin el registro del cierre no se puede afirmar cuál causó el incidente del Pixel.

Cambios preparados:

- El PNG se dibuja directamente a 1080 de ancho. El PDF mantiene 2160. Se libera el lienzo antes de abrir el selector.
- El archivo se prepara en caché privada mediante bloques de 96 KiB, con límites de tamaño y comprobación del desplazamiento.
- El selector recibe únicamente token, nombre, tipo y tamaño; no recibe la imagen ni base64. Capacitor puede restaurar esos argumentos pequeños al recrear la actividad.
- Al volver del selector, se copia con un búfer de 32 KiB fuera del hilo de interfaz y se confirma después de cerrar el archivo.
- Cancelaciones y errores no se muestran como guardado correcto. Se limpia el temporal al terminar. Los archivos compartidos caducan para limpieza en una preparación posterior pasadas 24 horas.
- Compartir utiliza también el archivo preparado, con permiso temporal de lectura y el proveedor de archivos existente.

La corrección nativa sigue pendiente de compilar y reproducir en el Pixel cuando se autorice. No se han obtenido registros del cierre del teléfono y no se da el fallo por verificado como resuelto.

## Las diez mejoras preparadas

| Mejora | Implementación | Comprobación y límite |
| --- | --- | --- |
| 1. Márgenes de Android | SystemBars y viewport contenido para reservar barras, recortes y teclado; configuración de actividad compatible con edge-to-edge. | Revisión del código nativo instalado. Validación real en Pixel pendiente. |
| 2. Formularios cómodos | Medidas en diálogo independiente con contenido desplazable y Guardar fijo; biberón con pie fijo. Borradores por bebé, confirmación tras persistencia y reintentos con identificador estable. | Borrador, guardado y dos tomas consecutivas comprobados en la vista local. Medidas comprobadas a 390×520; reducir la ventana no sustituye probar un teclado Android. |
| 3. Perfil unificado | Mismo formulario desde Ajustes y Crecimiento; nombres y fechas locales válidos, referencia de curvas opcional. | Pruebas de fechas imposibles, futuras, bisiestas y nombres. |
| 4. Audio | 17 WAV con atenuación y margen de nivel, unión de bucles por solapamiento y entrada progresiva nativa de 300 ms. Se distinguen seis sonidos que antes repetían otros archivos. | Pruebas de formato, niveles y duplicados. Audición subjetiva, transiciones y reproducción nativa pendientes. |
| 5. Nana personal | Sonido, volumen y duración por perfil, guardado explícito y preparación sin reproducción automática. | Guardar, recargar y escuchar comprobados con un perfil ficticio; se respetan ajustes posteriores en pantalla. |
| 6. Temporizador | Accesos de 15/30/45/60 minutos, pausa y tiempo restante claros, opción sin límite y máximo de 12 horas. | Pruebas de suspensión, pausa, reanudación y aplicación de duración; revisión visual. |
| 7. Crecimiento | Periodos de gráfica, selección táctil adaptada al ancho y consulta accesible de fecha, valor y referencias. | Prueba de coordenadas y lectura de medida en móvil. No se extrapolan tablas. |
| 8. Controles dentro de herramientas | Menú de pausa, continuar y finalizar en cabeceras de herramientas, guías y formulario de medidas. | Apertura y pausa dentro de Crecimiento comprobadas; ajuste de capas para que el menú quede visible. |
| 9. Coherencia visual | Botones y campos compartidos, tarjetas accesibles, contraste y tamaños de texto mejorados, tonos crema y azul oscuro. Diálogo con recorrido de foco contenido. | Inspección visual en móvil y ventana reducida. |
| 10. Recuerdos | Encuadre con arrastre, ampliación y posiciones; preferencias de diseño sin foto ni dedicatoria guardadas; botones Imagen/PDF/Compartir. | Exportaciones locales con luna y foto ficticia a 1080×1350 y de historia a 1080×1920. Formato recordado al recargar; foto no persistida. Compartir nativo pendiente. |

## Audio y conservación

Los originales siguen en Git y en `tmp/audio-originals` local. El script `scripts/polish_audio.py` usa una revisión original fija al ejecutarse en otro checkout, para evitar procesar dos veces un audio ya preparado. El informe `scratch/audio-quality-2026-10-17.json` documenta hashes y niveles.

Ventilador, secador, tren, océano, arroyo y grillos se han preparado como variantes sintéticas; sus descripciones lo indican. `waves.wav` conserva el alias histórico del ruido rosa. Las comprobaciones numéricas no sustituyen escuchar y valorar los bucles en el dispositivo.

No se han añadido servicios remotos, cuentas ni base de datos en la nube. Las pruebas de interfaz usaron un perfil y fotografías ficticios en el origen local de desarrollo, separado de los datos instalados en el teléfono.

## Validación de esta tanda

- 65 pruebas automáticas superadas, incluyendo transferencia exacta por bloques, cancelación, errores de almacenamiento/proveedor y limpieza.
- TypeScript comprobado sin generar aplicación.
- Exportaciones PNG inspeccionadas visualmente; formulario y editor de encuadre revisados en vista móvil.
- Resta la compilación Android, la comprobación del guardado en el Pixel y la escucha de los audios nuevos cuando Pablo lo indique.

Capturas y ejemplos locales de esta revisión: `output/pdf/nanapp-medidas-altura-reducida-2026-10-23.png`, `nanapp-encuadre-2026-10-23.png`, `nanapp-crecimiento-2026-10-23.png`, `nanapp-recuerdo-pantalla-2026-10-23.png`, `nanapp-postal-luna-2026-10-23.png` y `nanapp-postal-foto-2026-10-23.png`. Son evidencias de desarrollo, no pantallas del Pixel.
