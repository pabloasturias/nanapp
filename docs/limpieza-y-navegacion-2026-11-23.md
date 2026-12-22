# Limpieza de código y navegación de Nanapp

23 de noviembre de 2026. Proyecto confirmado por el usuario: Desktop/nanapp. La carpeta Documents/ChatGPT/nanapp estaba vacía; no se ha copiado ni movido el proyecto.

## Limpieza aplicada

Se recorrieron importaciones estáticas, dinámicas y de tipos desde index.tsx y se contrastaron las referencias con pruebas, Java, recursos y scripts. Se retiraron once módulos sin conexión a la aplicación actual:

- AboutModal, cuyo contenido ya estaba integrado en Historia.
- BrandLoader y SplashScreen de la interfaz antigua. Se conserva el arranque nativo de Android.
- InfoModal y QuickInfoModal, junto con sus rutas internas sin puntos de entrada actuales.
- NightCompanion, el modo nocturno retirado anteriormente por petición del usuario.
- CatalogArtwork, QuickLogFAB, SleepView y LastDaysChart, sustituidos o sin consumidores.
- useFavorites, el sistema anterior de favoritos; se conservan los favoritos actuales y la compatibilidad de datos antiguos.

También se han retirado importaciones, cálculos, estados y argumentos sin uso; entre ellos la opción de calidez que no podía activarse, cálculos de gráficas no mostrados, un resolutor de grabación que nunca se leía y una lectura de variables de entorno que no se utilizaba.

La comprobación de TypeScript incorpora ahora noUnusedLocals y noUnusedParameters para detectar nuevas acumulaciones. El recorrido final encuentra referencias para los 148 módulos examinados. Esto no prueba que cada rama, traducción o recurso nativo sea necesario: las referencias dinámicas y la compatibilidad se han tratado de forma conservadora.

## Recursos conservados fuera del paquete

Se movieron a assets/legacy tres imágenes antiguas sin referencias de ejecución: media-artwork-v2.png, premium_artwork.png y moon_logo.png. Se conservan íntegramente y dejan de copiarse desde public en futuras compilaciones: 3.532.488 bytes de recursos originales, aproximadamente 3,5 MB. No se ha medido el tamaño de una nueva APK.

No se eliminaron los sonidos duplicados por hash waves.wav y pink_noise.wav: el identificador histórico WAVES sigue utilizándose para Ruido Rosa y por preferencias antiguas. Tampoco se retiraron los originales de iconos y arranque que pueden servir para generar recursos Android. Los scripts de imágenes y los documentos de auditoría siguen disponibles.

## Mejoras aplicadas

- Nueve pantallas o ventanas secundarias cargan su código al utilizarse: Herramientas, Academia, Descubrir, Estadísticas, Historia, Ajustes, Tus datos, voces y recuerdos. Sonidos, el motor de reproducción y el aviso inicial continúan en la entrada principal. Se usan límites Suspense separados para que la carga secundaria no sustituya el reproductor entero. La reducción real de tiempo de arranque debe medirse con una nueva compilación en el teléfono.
- Descubrir conserva durante la sesión su sección, búsqueda, filtros, orden, número de elementos mostrados y posición de desplazamiento. Al recuperar una sección se mantiene un paso de Atrás hacia el menú. No se han alterado los enlaces de Amazon, sus etiquetas de afiliado, la estructura de menús ni el botón Ver producto.
- Academia recuerda la posición de su lista durante la sesión. No se ha añadido un historial de lectura permanente.
- La memoria de navegación es temporal y limitada. No escribe datos en servidores, preferencias o copias familiares; se reinicia al cerrar el proceso o recargar la aplicación. El desplazamiento se recupera cuando la lista ya está cargada y no se sobrescribe al desmontar la pantalla.

Referencias: [carga diferida en React](https://react.dev/reference/react/lazy) y [Suspense](https://react.dev/reference/react/Suspense).

## Verificación

- 180 pruebas existentes pasaron tras retirar el código antiguo.
- Batería final: 184 pruebas superadas, cero fallos y cero omitidas. Cuatro pruebas nuevas comprueban aislamiento de posiciones, copia de filtros, límite de memoria, espera a la lista cargada, conservación al desmontar y regreso a Descubrir con filtros y paso de Atrás correctos.
- TypeScript sin errores con las dos comprobaciones nuevas de código sin uso.
- Siete rutas de la vista local, incluidos los módulos modificados, responden HTTP 200. Esto comprueba transformación y entrega en desarrollo, no interacción Android real.
- git diff --check sin errores. Git mantiene avisos de normalización de finales de línea en algunos archivos.
- Evidencias: output/validation/limpieza-y-mejoras-2026-11-23.txt y output/validation/carga-local-2026-11-23.txt; regresiones en tests/view-memory.test.cjs.

No se ha generado APK o AAB, sincronizado Capacitor, ejecutado Gradle ni publicado nada. Siguen pendientes la compilación solicitada por el usuario y la comprobación en el Pixel de los cambios de navegación y carga.

## Mejoras posteriores a valorar

Antes de ampliar funciones, conviene comprobar áreas táctiles pequeñas (especialmente ordenar favoritos), probar texto grande y medir el arranque en el dispositivo. Separar las traducciones que no se usan en el lanzamiento español podría reducir más la entrada, conservando los textos para futuras versiones. Una reproducción directa de la voz guardada desde su tarjeta podría ahorrar un paso; todavía no se ha cambiado ese comportamiento.
