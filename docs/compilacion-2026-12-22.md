# Compilación de revisión: 22 de diciembre de 2026

APK local: `output/android/Nanapp-2026-12-22.apk` (excluida del repositorio).

- Comprobación de tipos correcta y 197 pruebas de lógica aprobadas.
- 34 campos de nueve formularios comprobados con Chromium, tamaños móviles y teclado simulado; navegación del menú comprobada.
- Android: assembleDebug y lintDebug completados. Lint: 0 errores y 41 avisos.
- 156 archivos de la compilación web comparados por contenido con los empaquetados en la APK.
- Firma de pruebas verificada y coincidente con la APK del 23 de noviembre; permite actualizar esa instalación.
- SHA-256 de la APK: `bfa8297b059392b258682aedee50044dc5828547646c00fe644fcce0bdd7a705`.

Durante esta compilación se corrigió un tipo incompatible en GrowthChart y se eliminó un envío duplicado del volumen. Las pruebas de sonido cargan ahora el controlador real de confirmación y esperan su resultado; se añadió una regresión para ajustes pendientes o rechazados por Android.

La APK incluye el estado actual del proyecto, incluidos los cambios guardados de recuerdos sociales, formularios, navegación y audio. Esta compilación no cierra las incidencias pendientes del pool. No se ha comprobado en un Pixel físico ni se ha preparado una entrega firmada para Google Play.
