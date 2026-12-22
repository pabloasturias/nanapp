# Nanapp: desarrollo y comprobación

Proyecto Android con React, Vite y Capacitor. Mantener el fondo de borde a borde; los controles respetan los márgenes de las barras del sistema.

## Verificación de interfaz

- Antes de dar por validado un cambio de formularios o navegación, ejecutar npm run check. Incluye tipos, pruebas de lógica y test:mobile-ui con Chromium aislado.
- test:mobile-ui usa datos ficticios y un teclado/viewport simulado. No equivale a comprobar el teclado Android, TalkBack, Bluetooth, llamadas o batería en un Pixel. Esas comprobaciones permanecen pendientes hasta observarlas.
- Para campos de texto comprobar que el texto y su selección se conservan y que el campo está dentro de la parte visible del contenedor después de foco, teclado, cambio de tamaño y texto grande. No basta con afirmar que un contenedor tiene overflow.
- Para enlaces del menú pulsar la acción real y comprobar el destino después de asentarse el historial. No combinar abrir pantalla y volver atrás.
- Si faltan navegador o dependencias, registrar la prueba como pendiente; no marcarla aprobada por compilar o por pasar solo las pruebas unitarias.
- El usuario ha pedido no generar otra APK hasta que indique compilar. La documentación y las comprobaciones de desarrollo no sustituyen esa instrucción.

Pool vivo: docs/pool-revision-nanapp.json. Mantener evidencias, hipótesis y pendientes separados, sin cerrar otras entradas por corregir una incidencia concreta.
