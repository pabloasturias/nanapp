# Nanapp para Android

Aplicación Android de sonidos y registro familiar, construida con React, TypeScript y Capacitor.
La interfaz se empaqueta dentro de Android: no requiere una web publicada ni un servidor propio.

Las nanas y el ruido blanco son la función principal. Los registros familiares y el recuerdo exportable son complementos.

## Funciones de desarrollo

- Reproducción y temporizador nativos; historial de escucha por bebé con puntos de guardado periódicos y recuperación de registros pendientes.
- Inicio de escucha refinado: última nana visible preparada sin reproducirse sola, volumen accesible, biblioteca desplazable y reproductor compacto al navegar por otras secciones. Se respeta la preferencia de reducir movimiento.
- Copias locales cifradas con contraseña, vista previa antes de recuperar y copia anterior al reemplazo. No existe recuperación de contraseña en un servidor.
- Recuerdo personalizable en PDF y PNG vertical: nanas, horarios y peso registrado. Los totales antiguos del dispositivo no se atribuyen automáticamente a perfiles.
- Postal emotiva para Instagram en publicación 4:5 o historia 9:16: foto local opcional, frases editables y detalle del zodiaco. La vista previa aparece primero y el guardado permanece visible.
- Edición de tomas y medidas, fechas anteriores y recuperación de registros retirados desde Ajustes.
- Tablas mensuales oficiales OMS: peso y perímetro de 0 a 60 meses; longitud tumbado de 0 a 24 meses. No se extrapolan percentiles sin referencia.

## Edición de crianza para Google Play (1.0.2)

Esta rama deriva de la versión completa `release/play-privacy-20261222` (1.0.1), que se conserva intacta. La edición para Play elimina de forma efectiva las herramientas de registro de vacunas, tratamientos, citas, notas clínicas, posición de la cabeza, información endocrina, y las guías médicas de fiebre, salud mental clínica, primeros auxilios, salud oral y recuperación posparto. No se pueden abrir ni mediante navegación, preferencias anteriores o rutas antiguas. Se conservan las funciones de crianza cotidiana (nanas, voz, sueño, alimentación, pañales, medidas/curvas de referencia OMS, rutinas, hitos y recuerdos, bienestar personal sin evaluación clínica), así como orientaciones generales de uso seguro. No hay diagnóstico, evaluación de síntomas, recomendaciones terapéuticas, conexión con profesionales ni servicios médicos. Las copias cifradas y el borrado conservan compatibilidad con los datos anteriores; no se destruyen los registros de versiones antiguas ni se crean nuevos registros mediante las herramientas retiradas. Se debe declarar con veracidad las funciones de sueño y nutrición/medidas y la posible conservación de datos históricos; la aceptación de Play depende de Google.

## Datos y privacidad

Los perfiles y registros se guardan en el dispositivo. No hay cuentas de Nanapp ni base de datos remota.
Las fotos de las postales se preparan en memoria, se vuelven a codificar sin metadatos de origen y no se guardan en el perfil ni en las copias. Al cambiar de bebé o cerrar el recuerdo se descartan. La imagen o PDF exportados sí incluyen los datos que la persona haya elegido compartir.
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

## Límites de la verificación de desarrollo

Las pruebas automáticas y la compilación verifican lógica y compatibilidad de construcción. No demuestran el comportamiento en todos los móviles Android.
El historial nativo guarda el avance cada 15 segundos y al pausar o parar. Si el proceso termina abruptamente, se recupera el último punto persistido; no se inventa el intervalo posterior.
