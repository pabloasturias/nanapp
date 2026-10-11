# Nanapp para Android

Aplicación Android de sonidos y registro familiar, construida con React, TypeScript y Capacitor.
La interfaz se empaqueta dentro de Android: no requiere una web publicada ni un servidor propio.

## Datos y privacidad

Los perfiles y registros se guardan en el dispositivo. No hay cuentas de Nanapp ni base de datos remota.
La integración incompleta de Google Drive se ha retirado. No se deben presentar servicios o copias no verificados como disponibles.
Los enlaces externos pueden abrir servicios de terceros. Las copias manuales deben tratarse como datos personales.

## Desarrollo y verificación

Requisitos: Node.js, JDK 21, Android SDK y Android Studio.

- `npm ci`: instalar dependencias.
- `npm test`: pruebas de regresión.
- `npm run typecheck`: comprobación de tipos.
- `npm run build`: generar la interfaz que se incorpora a Android.
- `npx cap sync android`: sincronizar recursos y plugins.
- Desde `android`, `gradlew.bat assembleDebug`: generar APK de desarrollo.
- `npx cap open android`: abrir el proyecto Android.

`npm run dev` y `npm run preview` son herramientas locales de desarrollo. No publican una web ni sustituyen las pruebas Android.
La aplicación usa el identificador `com.pabloasturias.nanapp`. Las versiones de producción requieren firma y validación independiente.

## Antes de publicar

Validar audio con pantalla bloqueada, temporizador, permisos, almacenamiento, actualización y recuperación de datos en Android real.
Completar las declaraciones de Google Play y una política de privacidad coherente con el paquete final.
