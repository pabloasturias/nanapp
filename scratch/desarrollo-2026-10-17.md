# Nanapp: mejoras de desarrollo del 17 de octubre de 2026

La nana sigue siendo el centro de la aplicación. Este trabajo no incluye publicación, Play Console ni pruebas con usuarios.

## Implementado y revisado

1. Audio Android: pausa sin destruir el reproductor, reanudación desde la notificación sin reiniciarlo desde JavaScript, foco de audio, desconexión de auriculares y limpieza del servicio. Las peticiones de reproducción canceladas durante un permiso ya no pueden reactivar una nana anterior. La interfaz consulta el estado real al volver a primer plano. No se mantiene la pantalla encendida.
2. Temporizador Android independiente de la pantalla. El contador se basa en tiempo transcurrido, conserva la pausa y distingue explícitamente «Sin límite». Se elimina la segunda sesión multimedia silenciosa de la interfaz Android.
3. Historial nativo por bebé con puntos de guardado cada 15 segundos, al pausar, cambiar de perfil/sonido y parar. Una bandeja independiente conserva lo pendiente hasta que el almacenamiento de la app confirma su escritura. Reimportar un punto de guardado no duplica sesiones ni minutos.
4. Historial y totales nuevos se guardan en un único valor coherente. Los totales y registros antiguos se conservan como origen de migración; no se atribuyen fechas ni bebés inventados.
5. Copias cifradas AES-GCM con contraseña, vista previa y recuperación validada. Se sincroniza lo pendiente del historial antes de exportar. La restauración conserva un diario y vuelve a la copia anterior si falla. Si también falla esa vuelta, se bloquean escrituras hasta recuperar al reiniciar.
6. Aislamiento por perfil ampliado a herramientas y tratamientos. Registros y configuraciones sin perfil disponible quedan conservados aparte. Correcciones de notas fijadas y finalización de siestas.
7. Recuerdo PDF y PNG 1080×1350: nombre opcional, periodo, dedicatoria, sonido más escuchado, distribución horaria y peso. Se han revisado el PDF renderizado, sus escalas y el ajuste de textos largos. La muestra utiliza exclusivamente datos ficticios.
8. Las tablas aproximadas de crecimiento se sustituyen por filas oficiales mensuales. Peso y perímetro: 0–60 meses; longitud tumbado: 0–24 meses. Sexo desconocido y edades fuera de rango no se extrapolan.
9. Tomas: fecha y hora anteriores, edición sin duplicados y retirada recuperable. Medidas: coma/punto decimal, validación de positivos y fechas, edición preservando el perfil original. Los registros nuevos reciben identificadores estables.
10. Recuperación de registros retirados desde Ajustes, conservando el perfil original y las entradas posteriores. Esta función no puede recuperar borrados de versiones anteriores.
11. Se retiran controles que prometían avisos de medicación sin programarlos y el filtro de calidez que no se aplicaba. El botiquín se presenta como registro manual; no muestra un supuesto estado diario de vitamina D por defecto.
12. La elección y orden de nanas se leen antes de la primera escritura, para que el arranque no los restablezca. Si las preferencias son ilegibles, se conservan y se muestra un aviso. Se añaden nombres accesibles a los controles principales y se unifica la etiqueta de desarrollo.

## Comprobación

- 44 pruebas automáticas superadas: aislamiento, escrituras, recuperación interrumpida y fallida, diario local si el puente nativo falla, cifrado y manipulación de copias, duplicados de audio, confirmación tras persistencia, fechas locales, validación de medidas, referencias OMS, recuperación de retiradas y preferencias al iniciar.
- Comprobación de tipos y compilación Android completadas (ver registro de compilación final).
- Comprobación de interfaz en un origen local separado, con perfil ficticio: toma de ayer 2,5 oz → 74 ml, edición a 3 oz → 89 ml sin segunda toma, retirada y recuperación desde Ajustes. Medida 5,8 kg/61 cm corregida a 5,9 kg sin duplicado. Vista previa del recuerdo revisada.
- Sesión de nana con volumen cero: una sola sesión aparece con ruido blanco como favorito; exportación PDF desde la interfaz completada. Los archivos generados de Android quedan fuera de la vigilancia del servidor local para evitar que recompilar interrumpa la vista de desarrollo.
- PDF de muestra: una página, imagen de alta resolución; PNG social 1080×1350. Renderizado inspeccionado sin solapamientos.

## Límites y siguientes tareas de desarrollo

- La compilación no sustituye la comprobación del servicio de audio y del selector de archivos en Android real. No se afirma que esa verificación se haya completado.
- Ante cierre abrupto se conserva el último punto de escucha persistido. Puede faltar el tramo posterior, de aproximadamente hasta 15 segundos; no se añade duración estimada hasta el siguiente arranque.
- La edición específica se ha incorporado a tomas y medidas; queda extender formularios de corrección equivalentes al resto de herramientas.
- Los avisos de medicación no se ofrecen como disponibles. Implementarlos exigiría otra tarea de desarrollo completa.
- Queda una revisión más amplia del contenido informativo antiguo y del rendimiento con historiales grandes. No se ha declarado completada una auditoría clínica de la aplicación.

## Fuentes de las tablas

- https://www.who.int/tools/child-growth-standards/standards/weight-for-age
- https://www.who.int/tools/child-growth-standards/standards/length-height-for-age
- https://www.who.int/tools/child-growth-standards/standards/head-circumference-for-age
