# Auditoría de Nanapp para Android

22 de noviembre de 2026. Revisión y corrección con tres agentes especializados en Android nativo, navegación y formularios, y persistencia local; integración y revisión cruzada de exportación y dependencias por el agente principal.

Las correcciones están aplicadas al proyecto y pasan las pruebas de desarrollo indicadas abajo. La aceptación de la versión Android requiere todavía compilar e instalar esta revisión: la APK del 1 de noviembre no incluye estos cambios. No se ha generado una APK o AAB, ejecutado Gradle, sincronizado Capacitor ni publicado nada durante esta auditoría.

## Hallazgos corregidos

P1 indica riesgo de pérdida de registros, reproducción incorrecta o fallo de una función principal. P2 indica un problema de navegación, recuperación, compatibilidad o protección del acceso a archivos.

| Prioridad | Problema | Corrección aplicada |
| --- | --- | --- |
| P1 | Una lectura nativa incompleta permitía iniciar con un espejo local antiguo y potencialmente reemplazar información más reciente. | El arranque falla sin montar formularios escribibles; conserva los datos y muestra la recuperación fallida. |
| P1 | Retirar un registro podía guardar su eliminación aunque fallara la escritura de su copia recuperable. | Primero se confirma la papelera y después se modifica el historial. Se mantienen altas concurrentes y se evitan dobles pulsaciones. |
| P1 | Recuperar registros podía eliminar la copia retirada antes de confirmar el historial recuperado. | Se espera la persistencia antes de retirar el lote; los reintentos deduplican por identidad y perfil. |
| P1 | Crear o editar un perfil cerraba el formulario antes de confirmar que Android lo había guardado. | Persistencia explícita, bloqueo de envíos simultáneos y publicación del nuevo perfil solo después de confirmar. Un fallo conserva el formulario; un fallo también al recuperar el estado anterior se comunica sin prometer una recuperación confirmada. |
| P1 | Editar registros antiguos sin identificador y reintentar después de cambiar la fecha podía actualizar el registro equivocado o conservar valores anteriores. | Identidad estable de la edición y del reintento, también en Biberón y Crecimiento. |
| P1 | El widget podía mostrar una voz nueva y reproducir el archivo preparado de una voz anterior. | Identidad persistida del archivo preparado, comprobada en widget, puente y reproductor. Un archivo antiguo o incompleto no se trata como la voz elegida. |
| P1 | Un reproductor en error podía lanzar otra excepción al detenerlo o liberar sus recursos. | Limpieza segura de los reproductores y detención ante errores asíncronos. |
| P1 | Un fallo al promover el servicio multimedia podía dejar que la reproducción continuase o provocase un error posterior de Android. | Se detiene el servicio si no puede pasar a primer plano. |
| P2 | Atrás podía cerrar la herramienta completa estando abierto un formulario local. | La capa visible recibe primero Atrás/Escape; se protegen cambios sin guardar y se bloquea salir durante la persistencia. |
| P2 | La navegación desde notificación, widget o acceso al reproductor podía desmontar un formulario o una grabación. | Navegación aplazada hasta cerrar las capas protegidas. |
| P2 | Salir durante permisos, finalización o guardado de una grabación podía descartarla. | La grabación se termina antes de salir, el borrador queda para revisión y el guardado bloquea el cierre. |
| P2 | El resultado de guardar un archivo podía perderse en la interfaz después de que Android reconstruyera la actividad. | Se atiende `appRestoredResult` para el guardado de Nanapp y se diferencia cancelación, éxito y fallo sin mostrar errores internos. |
| P2 | Los avisos Android de la familia anterior podían seguir programados después de importar otra copia. | Se cancelan antes de reemplazar los datos. La vista previa explica que los avisos importados no se programan automáticamente. |
| P2 | Denegar foco de audio hacía desaparecer la selección; detener una selección en pausa podía publicar un estado de pausa obsoleto. | Selección recuperable cuando no hay foco y estado detenido publicado después de limpiar el servicio. |
| P2 | La notificación abría la actividad sin dirigir a Sonidos. | Se usa el enlace interno del reproductor, respetando las capas protegidas. |
| P2 | El permiso de grabación implicaba que el micrófono era hardware obligatorio. | Micrófono declarado opcional para conservar la función principal en otros dispositivos. |
| P2 | Entradas nativas podían incluir volumen o duración no finitos o un archivo ajeno al catálogo. | Validación compartida de catálogo, volumen y temporizador antes de reproducir. |
| P2 | El proveedor de archivos autorizaba rutas demasiado amplias y el guardado aceptaba destinos inesperados. | Solo se comparten recuerdos preparados y fotografías de la carpeta usada por Capacitor. Se rechazan destinos que no sean `content://` y el proveedor privado de Nanapp, incluidos sus alias con ID de usuario. |

Las rutas de cámara se han contrastado con el `BridgeWebChromeClient` instalado: usa `getExternalFilesDir(Environment.DIRECTORY_PICTURES)`. Se mantienen los permisos temporales de lectura de los archivos compartidos. El endurecimiento sigue la [guía oficial de FileProvider](https://developer.android.com/privacy-and-security/risks/file-providers).

## Dependencias

La revisión completa inicial detectó 33 entradas afectadas en el árbol de desarrollo, correspondientes a los avisos de Zod, Vite, glob y minimatch y sus dependencias. Jimp solo se usa en scripts de preparación de imágenes y se ha clasificado como herramienta de desarrollo.

Se aplicaron actualizaciones compatibles con las restricciones del proyecto, sin `--force` ni ejecución de scripts de instalación: entre ellas Vite 6.4.6, Jimp 1.7.0 y las dependencias transitivas corregidas. La instalación se ha alineado con el archivo de versiones fijadas. El resultado de `npm audit` tras la corrección es **cero vulnerabilidades conocidas**, incluyendo desarrollo; esto describe el resultado del registro consultado, no una garantía de ausencia de fallos.

Se verificó la herramienta de imágenes mediante creación, codificación, lectura, cambio de tamaño y recorte de una imagen sintética, sin modificar los recursos de Nanapp.

## Verificación completada

- Batería completa: **180 pruebas superadas, cero fallos y cero omitidas**. La base anterior tenía 150. Las 30 nuevas cubren ocho casos nativos aislados, once de datos, nueve de navegación/formularios y dos de políticas de exportación.
- TypeScript sin errores.
- Tras los últimos ajustes de mensajes, las once pruebas de datos y las nueve de navegación se repitieron correctamente.
- Los contratos Java de reproducción y exportación se compilaron y ejecutaron aisladamente con un JDK. No son una compilación de la aplicación ni una prueba de `MediaPlayer`, actividad o launcher Android.
- Los 23 archivos XML de Android se leen correctamente. `git diff --check` no encuentra errores de espacios; Git avisa de normalización de finales de línea en algunos archivos existentes.
- Vista local con Vite actualizado: nueve rutas de entrada, estilos y módulos corregidos responden HTTP 200. Esta comprobación no sustituye una prueba del flujo de usuario en Android.

Evidencias locales:

- `output/validation/auditoria-base-2026-11-22.txt`
- `output/validation/auditoria-final-2026-11-22.txt`
- `output/validation/auditoria-types-2026-11-22.txt`
- `output/validation/auditoria-dependencias-final-2026-11-22.json`
- `output/validation/auditoria-vista-local-2026-11-22.txt`

## Validación Android pendiente

Antes de considerar esta revisión una versión final validada:

1. Compilar y sincronizar la revisión completa, después de la indicación del usuario. Comprobar también una compilación de publicación con reducción y minificación activadas.
2. En el Pixel, probar reproducción con pantalla bloqueada, temporizador, llamadas, pérdida de foco, desconexión de Bluetooth y parada desde cada control.
3. Grabar, guardar, cambiar y retirar voces; usar el widget después de cada cambio y después de cerrar la app. Denegar y volver a conceder permisos.
4. Usar Atrás con teclado abierto, formularios modificados y guardados en curso; tocar la notificación mientras hay una capa protegida.
5. Guardar y compartir imágenes/PDF, cancelar el selector y repetir el retorno después de que Android reconstruya la actividad. Esta auditoría no demuestra por sí sola que el antiguo cierre del Pixel haya desaparecido.
6. Exportar y restaurar una copia cifrada con datos sintéticos, comprobar sus perfiles y revisar el estado real de los avisos. No se han importado, borrado ni modificado datos familiares reales en esta sesión.

Los cambios previos del proyecto se han conservado. No se ha hecho un commit ni se ha accedido a Play Console. La política de privacidad pública, declaraciones y firma de publicación se gestionan aparte de la validación técnica de este informe.
