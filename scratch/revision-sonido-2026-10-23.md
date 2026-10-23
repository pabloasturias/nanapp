# Nanapp · revisión y mejora del sonido · 23 de octubre de 2026

Tanda sobre `041689a0b637900c25ec3b5a24501ecdf98c9b49`. Se han revisado técnicamente los 16 sonidos del catálogo y el alias histórico del ruido rosa. Los archivos anteriores permanecen en Git. No se ha compilado la aplicación, ejecutado Gradle ni sincronizado Capacitor.

## Diagnóstico

La base de ruido blanco/rosa/marrón tenía los espectros esperados y los masters anteriores no mostraban saturación digital. Los problemas principales eran otros:

- Ciclos de 9,88 segundos; el solapamiento anterior acortaba también latidos y música sin respetar su frase completa.
- Normalizar únicamente el RMS dejaba una diferencia de casi 5 dB de energía ponderada entre las pistas principales.
- El ruido blanco concentraba aproximadamente el 64 % de su energía por encima de 8 kHz. Podía resultar demasiado brillante respecto al resto.
- El ruido marrón destinaba una parte considerable de energía a graves muy bajos. Las pistas basadas en él se distinguían poco en algunos timbres.
- La caja de música tenía aproximadamente un 4 % de bloques de 100 ms casi silenciosos.
- En la vista de desarrollo se descargaba/recreaba la pista al pausar. Los cambios rápidos y los temporizadores de fundido podían dejar colas de audio pendientes.
- En Android, el cambio de volumen era inmediato y el temporizador terminaba cortando el servicio. El siguiente reproductor del bucle recuperaba el volumen nominal, en lugar de conservar el nivel del fundido.

Esta revisión utiliza mediciones de las señales y revisión del motor. No incluye una escucha humana ni una prueba de altavoz en el Pixel; no se presenta como una certificación de calidad perceptiva.

## Cambios en las pistas

Todos los masters nuevos son PCM16 mono a 32 kHz, con ciclos periódicos de 24 segundos, sin descargar grabaciones. La síntesis y la melodía son originales del proyecto. Las colas de los eventos atraviesan el final del ciclo y continúan al principio; no se trunca una respiración o una nota para disimular la unión.

| Sonido | Cambio |
| --- | --- |
| Ruido blanco | Espectro plano en la banda central, menos extremo agudo; la energía por encima de 8 kHz baja aproximadamente al 20 %. |
| Ruido rosa | Pendiente de aproximadamente −3 dB por octava, graves muy bajos recortados y extremo agudo más suave. |
| Ruido marrón | Pendiente de aproximadamente −6 dB por octava y menos energía que no aporta al timbre del móvil. |
| Latidos | Ciclo completo de latidos dobles, transitorios redondeados y armónicos para que no dependa solo del subgrave. |
| Shhh | Respiraciones de tres segundos con ataque gradual y salida más larga; fondo discreto entre respiraciones. |
| Lluvia | Fondo continuo y gotas de ruido filtrado; sin truenos ni tonos aislados de gotas. |
| Mar | Dos movimientos de oleaje superpuestos, con fondo continuo en los valles. |
| Secador | Aire amplio con cuerpo, menos extremo agudo. |
| Bosque | Fondo de hojas y pequeños cantos sintéticos separados; no se anuncia como grabación natural. |
| Ventilador | Aire y motor discretos, diferenciados del secador y del ruido marrón. |
| Tren | Fondo grave y pares de golpes amortiguados en ciclos completos. |
| Ronroneo | Textura modulada con respiración suave y presencia en frecuencias reproducibles por el móvil. |
| Arroyo | Agua continua y pequeñas fluctuaciones de ruido, sin burbujas basadas en pitidos sinusoidales. |
| Caja de música | Frase original con campanillas redondeadas y colas superpuestas; sin bloques casi silenciosos. |
| Fuego | Fondo cálido y pequeños crepitados de ruido, con transitorios contenidos. |
| Grillos | Pulsos más discretos y fondo suave; nivel deliberadamente inferior al de los ruidos continuos. |

Los ambientes de naturaleza, aparatos y animales siguen siendo sintéticos. Las descripciones se han ajustado para reflejarlo. Se mantienen los identificadores existentes, la selección guardada, las nanas personales y su historial; `waves.wav` continúa siendo el ruido rosa y `pink_noise.wav` su alias de compatibilidad.

## Nivel y comprobaciones acústicas

El ajuste usa energía ponderada K estimada sobre un ciclo continuo. Las ecuaciones de los filtros toman como referencia las etapas DeMan de [pyloudnorm](https://github.com/csteinmetz1/pyloudnorm/blob/master/pyloudnorm/iirfilter.py). El [medidor de referencia](https://github.com/csteinmetz1/pyloudnorm/blob/master/pyloudnorm/meter.py) también aplica bloques y puertas de nivel; este analizador propio no implementa esas puertas y no se denomina medidor LUFS certificado.

- Objetivo principal: −26 dB ponderados estimados; diferencia final entre pistas principales inferior a 0,4 dB.
- Latidos y música: −28 dB; grillos: −32 dB, deliberadamente más discretos.
- Techo RMS: −24 dBFS; pico interpolado cuatro veces inferior a 0,321 de escala completa.
- Comprobaciones de componente continua, unión de bucle, formato, pendiente espectral y correspondencia entre archivos y hashes del informe.
- Estos valores describen los archivos digitales, no el nivel acústico de un altavoz o unos auriculares.

La biblioteca pasa de aproximadamente 14,8 MB a 26,1 MB sin comprimir: unos 11,3 MB adicionales a cambio de ciclos más largos. No se ha medido el tamaño de un APK nuevo porque no se ha generado.

## Motor de reproducción

Android, preparado en código y pendiente de compilar/probar en dispositivo:

- Entrada progresiva de 1,2 segundos, con curva suave.
- Cambios de volumen suavizados durante 120 ms.
- Atenuación durante los últimos ocho segundos del temporizador. Al ampliar o desactivar el temporizador durante esa salida, el volumen vuelve gradualmente.
- El siguiente reproductor de un bucle conserva el nivel efectivo de los fundidos.
- Órdenes repetidas de reproducir no reinician una frase que ya está sonando.
- Se descartan callbacks de reproductores que pertenecen a una selección anterior.
- Se mantiene la pausa inmediata al perder foco de audio o desconectar auriculares.

Vista de desarrollo:

- Howler usa Web Audio para repetir el búfer decodificado.
- El cambio espera al inicio de la pista entrante antes de desvanecer la anterior.
- Pausar y continuar reutiliza el mismo reproductor y su posición.
- Cancelación y limpieza de selecciones pendientes y colas de fundido.
- Un fallo al cargar otra nana conserva la anterior y corrige el estado mostrado.
- Silenciar alcanza también a las pistas que todavía están saliendo.
- Una salida larga al terminar el temporizador se acorta si se inicia otra nana.

No se ha implementado ni verificado un fundido cruzado entre pistas distintas en Android; allí se conserva el relevo nativo de bucle y se mejora la entrada. La continuidad real de ese relevo requiere comprobar el teléfono.

## Validación y reproducción

- 76 pruebas Node superadas: datos anteriores, formatos y espectros nuevos, hashes y nueve recorridos del motor de reproducción.
- Tres pruebas del analizador superadas: calibración a 1 kHz, consistencia entre frecuencias de muestreo, detección de picos entre muestras y unión de ciclo.
- TypeScript comprobado sin generar aplicación.
- Los masters se generan de forma determinista; segunda generación en carpeta temporal comparada con los archivos del catálogo.
- Pendiente: escucha humana comparativa, altavoz del Pixel, auriculares, reproducción con pantalla apagada y temporizador nativo. No se han presentado esos recorridos como probados.

Herramientas: `scripts/polish_audio.py`, `scripts/audio_quality.py`. El generador prepara y valida todos los masters en una carpeta temporal antes de reemplazar el catálogo. El informe completo antes/después con hashes es `scratch/audio-review-2026-10-23.json`.

Muestras independientes, sin instalar aplicación: `output/audio/lluvia-2026-10-23.wav`, `output/audio/mar-2026-10-23.wav` y `output/audio/caja-de-musica-2026-10-23.wav`.
