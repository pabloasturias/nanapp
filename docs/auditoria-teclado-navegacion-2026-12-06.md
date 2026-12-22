# Teclado, escritura y navegación: auditoría y corrección

6 de diciembre de 2026. Proyecto: C:/Users/Pablo/Desktop/nanapp. Incidencias comunicadas por el usuario: Sobre Nanapp devuelve al mismo menú y los campos de primeras palabras quedan tapados al escribir; hay síntomas similares en otros lugares.

## Reproducción y causas

### Menú Sobre Nanapp

SettingsModal ejecutaba onGoToStory seguido de onClose. El primero añadía el destino story y el segundo ejecutaba history.back, deshaciendo el cambio. La prueba pulsando el botón real terminó en {tab:audio,modal:settings}, con Ajustes abierto. Se eliminó el segundo movimiento de historial. También se permite navegar a la pestaña ya activa cuando hay un menú abierto, para no dejar Ajustes bloqueando ese destino.

Se comprueban dos entradas consecutivas, incluida la apertura desde la propia pantalla de información. En ambas queda story y el menú cerrado.

### Primeras palabras y formularios compartidos

Con 360 píxeles visibles, Contexto de la palabra quedaba entre y432 e y526. RecordDialog reducía su altura, pero los campos no se recolocaban después. El fieldset tenía clientHeight176 y scrollHeight459; scrollTop permanecía0 incluso después de asignar300. El contenedor aparentemente desplazable no desplazaba realmente sus hijos en Chromium. Una prueba de hooks o una lectura de overflow no detectaban esa particularidad de disposición.

Se separó el desplazamiento en un div real; el fieldset sigue deshabilitando los controles durante el guardado. Se añadió una adaptación compartida a visualViewport y a su offset, con rescate del campo activo tras foco, entrada, resize y scroll visual. Se conserva texto/selección y se evita desplazar un campo ya visible. Cuando cabe, se incluye la etiqueta. Se reduce espacio de encabezado/pie al escribir y se conserva el fondo de borde a borde al cerrar el teclado.

En la misma reproducción posterior, el textarea quedó entre y160 e y254. El resultado depende del tamaño, pero el criterio es geométrico: dentro del área visible y del contenedor que lo recorta.

Android declara ahora windowSoftInputMode=adjustResize. El código instalado de SystemBars ya maneja insets de IME; no se añade una resta duplicada del teclado. El meta interactive-widget=resizes-content ayuda al navegador de prueba compatible: no se presenta como sustituto del manejo nativo del WebView. Referencias primarias: [Android: comportamiento de la actividad y teclado](https://developer.android.com/guide/topics/manifest/activity-element), [Chrome: cambios de viewport al abrir teclado](https://developer.chrome.com/blog/viewport-resize-behavior).

### Hallazgos relacionados

- NAN-027 pasó de hipótesis a reproducción: con 320 px y texto grande, Guardar perfil llegaba a x328.97. Se redujeron cajas interiores y se apilaron acciones en móvil. El límite derecho posterior es267px; el campo aumenta de142 a214px de ancho.
- El enlace de valoración apuntaba a com.nanapp.android, distinto de com.pabloasturias.nanapp en la configuración real. Se corrigió el destino y se compara en una regresión. No se afirma que la ficha esté publicada ni se ha probado su disponibilidad externa.
- TypeScript detectó tres dependencias incompletas del lote social interrumpido: displayDates, growthLabels y StoryMonth.heightMethod. Se completaron referencias/metadato para dejar el código válido. No equivale a integrar toda la experiencia de historias pendiente ni a cerrar todo el pool.

## Por qué se escapó

1. La cobertura anterior se concentraba en funciones, datos y recorridos de código; no ejecutaba suficientemente la pantalla real.
2. Tener visualViewport y overflow en el código se interpretó como protección suficiente. Faltaba comprobar las coordenadas del campo después de abrir el teclado y verificar que el scroll funcionaba realmente en el navegador.
3. Abrir la pantalla y cerrar el modal se razonaron como acciones aisladas. Faltaba ejecutar la secuencia completa y esperar el resultado del historial.
4. El número de pruebas verdes no demostraba que hubiera pruebas de esos recorridos. Las 191 pruebas anteriores no incluían estas regresiones.
5. Los informes dejaban el Pixel pendiente, pero eso no sustituía una comprobación de interfaz. Ahora la revisión de código, la prueba de navegador con teclado simulado y el Pixel son estados distintos.

Es un hueco de cobertura de las revisiones anteriores, no un fallo de uso del usuario. La corrección del método consiste en añadir evidencia repetible y no dar por verificada una interacción a partir de sus clases o handlers.

## Comprobación repetible

- npm run check ejecuta TypeScript, la batería de lógica y npm run test:mobile-ui.
- tests/keyboard-navigation.test.cjs comprueba navegación sin undo, conservación de texto/selección, estabilidad al escribir, offset/fallback, limpieza de listeners y destino del enlace de valoración.
- tests/mobile-ui.cjs utiliza la compilación web de producción y arranca un servidor preview local propio, usa contextos de navegador aislados y datos ficticios. Playwright está fijado como dependencia de desarrollo. Requiere Chromium: usa Chrome/Edge instalado en Windows; en otros entornos puede instalarse el navegador de Playwright o indicar NANAPP_TEST_BROWSER. No usa sesiones ni datos del navegador personal.
- Se probaron palabras, notas, recuerdos, alimentos, citas, rutinas, avisos, crecimiento y perfil. Las 34 comprobaciones de campos incluyen dos configuraciones: 393 px/texto normal y 320 px/texto grande, altura visible de 360 px y offset visual de 24 px. También se valida que no desaparezca el texto escrito y que el perfil no desborde horizontalmente.
- Los locators esperan las pantallas reales, sin confundir la optimización inicial de Vite con un fallo del campo. Los intentos iniciales con un timeout de 5 s para networkidle fallaron por arranque en frío; se corrigió el arnés para esperar DOM y controles. No se registraron como errores del producto.
- Evidencia: output/validation/mobile-ui-results.json, capturas primeras-palabras-320/393-2026-12-06.png, reproducción anterior y posterior de teclado y menú.

No se han probado físicamente el IME de Android, TalkBack, teclados distintos, llamadas, Bluetooth o batería. No hay APK nueva. El resto del pool conserva sus estados abiertos/propuestos.

## Dependencias de herramientas

La auditoría actual de npm encontró avisos nuevos respecto a noviembre. Las actualizaciones compatibles corrigieron cross-spawn y minimatch. Queda un aviso alto en tar 7.5.24 de Capacitor CLI 8.3.3. Las versiones compatibles consultadas mantienen el rango 7; no se fuerza tar8 mediante un override no validado ni un cambio mayor del entorno. Está registrado como NAN-033 y afecta a herramientas de desarrollo, no demuestra un fallo de la aplicación instalada. No se afirma cero vulnerabilidades.

## Resultado final

El comando npm run check terminó correctamente: TypeScript, 196 pruebas de lógica (0 fallos/omitidas), compilación web Vite y navegador Chromium sobre preview de producción. Hay 34 comprobaciones de campos en nueve formularios y dos accesos consecutivos al menú en cada tamaño. No se ha compilado ni generado APK, ejecutado Gradle o sincronizado Capacitor. El archivo APK del 23 de noviembre permanece sin cambios.

La prueba sobre preview evita que recargas automáticas de desarrollo reinicien el estado de navegación de la prueba; no se atribuye la intermitencia de ese entorno al producto sin prueba. Las ejecuciones fallidas del arnés y sus ajustes están registradas en esta sesión; solo esta ejecución conjunta se considera aprobada.

La evidencia es suficiente para la corrección de código y disposición en Chromium, no para cerrar el teclado físico del Pixel. Se conservan sin cerrar los pendientes anteriores del pool y el aviso alto de tar de herramientas.
