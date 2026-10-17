# Nanapp: estado comprobado el 17 de octubre de 2026

Nota histórica: este estado corresponde a la consulta previa a la tanda de desarrollo del mismo día. Para el trabajo posterior, consultar `desarrollo-2026-10-17.md`. La publicación queda fuera del alcance actual por indicación del usuario.

## Producto acordado

Android. Nanas y ruido blanco como función principal; las herramientas y el recuerdo son complementos. Sin propuesta de modo nocturno, sin cuenta de Nanapp ni servidor propio. Fecha de lanzamiento flexible.

## Trabajo terminado antes de la última tanda

Repositorio recuperado en `codex/android-local`, hasta el commit `6536ec8`. Persistencia de perfiles, escrituras compartidas, biberón, cantidades, estadísticas reales y aislamiento inicial corregidos. Se generó APK de desarrollo.

## Última tanda implementada, todavía pendiente de cierre

Los cambios están guardados en los archivos de trabajo; aún no hay commit que cierre esta tanda ni paquete final actualizado con todas las últimas correcciones.

- Copias locales cifradas con contraseña, validación previa a recuperación, copia anterior y recuperación de una restauración interrumpida.
- Historial de sonidos por bebé y horas de escucha.
- Recuerdo personalizable: nombre, periodo, dedicatoria, nana más escuchada, horarios y curva de peso. Exportación PDF e imagen vertical 1080 × 1350. Muestra con datos ficticios en `output/pdf`.
- Tabla oficial OMS de peso de 0 a 60 meses para el recuerdo; las demás tablas antiguas de crecimiento siguen pendientes de auditoría.
- Separación por perfil ampliada a herramientas y tratamientos. Historial sin perfil conservado aparte.
- Correcciones de notas fijadas y de finalizar una siesta.
- Temporizador basado en tiempo transcurrido, apagado nativo y revisión de pausas, foco de audio y notificaciones Android.

Última ejecución registrada: 34 pruebas automáticas y comprobación de tipos superadas. La muestra PDF se abrió y revisó visualmente. Prueba local de una nana con volumen cero: sesión registrada; cambios de nombre visible, crecimiento y dedicatoria reflejados en la vista previa.

## Pendiente antes de publicar, por orden

1. Cerrar la revisión del audio nativo y de la recuperación de datos; revisar los cambios, guardar un commit y recompilar el paquete con las últimas correcciones. El APK existente es de desarrollo y anterior a algunas de ellas.
2. Instalar en Android real: pantalla bloqueada, segundo plano prolongado, llamadas, auriculares, permisos denegados, pausa/reanudar desde notificación, cambio de nana, temporizador con pantalla apagada, guardar PDF/PNG y recuperar una copia. Comprobar también actualización de la app sin pérdida de datos.
3. Auditar las tablas antiguas y el contenido sanitario; retirar o terminar controles que prometen funciones incompletas. Hay un botón de avisos de medicación cuyo código aún no programa los avisos. Unificar versiones: la interfaz aún dice `v4.1 · Final`, mientras Android declara `1.0`/código 1.
4. Resolver y documentar las copias automáticas del sistema: `android:allowBackup` sigue activo. No confundir ausencia de servidor propio con ausencia de posibles copias del sistema Android.
5. Preparar política de privacidad pública, correo de contacto, ficha, imágenes, clasificación, público objetivo, Seguridad de los datos, declaración de funciones de salud y servicio de reproducción. Revisar el paquete y los enlaces externos finales.
6. Comprobar cuenta y acceso de Play Console, firma y custodia de claves; generar y probar un AAB de producción firmado. La configuración actual apunta a API 36.
7. Distribuir pruebas internas; después prueba cerrada y correcciones. Si se aplica el requisito de cuenta personal creada después del 13/11/2023: al menos 12 participantes inscritos continuamente durante 14 días antes de solicitar acceso a producción. No consta comprobación de la cuenta de Pablo.

## Límites que deben comunicarse

No se ha verificado esta última versión en un móvil real. No hay AAB firmado de publicación ni subida de esta tanda a Play Console comprobados. No se pueden reconstruir fechas ni favoritos por bebé a partir de los totales antiguos de audio. El historial nuevo se guarda al pausar/parar/cambiar de nana; hay que revisar el comportamiento si Android termina el proceso abruptamente. No prometer fiabilidad clínica de percentiles ni avisos sanitarios sin auditar las funciones correspondientes.

## Referencias oficiales consultadas

- https://support.google.com/googleplay/android-developer/answer/14151465?hl=es
- https://support.google.com/googleplay/android-developer/answer/11926878?hl=es
- https://support.google.com/googleplay/android-developer/answer/10787469?hl=es
- https://support.google.com/googleplay/android-developer/answer/14738291?hl=en
