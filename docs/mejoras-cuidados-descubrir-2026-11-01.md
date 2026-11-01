# Cuidados y Descubrir: cambios implementados

1 de noviembre de 2026. Continúa la revisión de seguridad pediátrica del mismo día. Se aplica la autorización de implementar las propuestas salvo el cambio de sonido. Se incorpora la petición posterior de mejorar Descubrir para monetización.

## Sonido excluido de los cambios

No se han cambiado el reproductor, sus archivos, ganancia, volumen, temporizador, combinaciones guardadas ni controles nativos. La única modificación de `App.tsx` permite que Atrás cierre la ficha de producto en Android. No se ha generado una APK ni sincronizado recursos Android.

## Cuidados

- Medicación: diario manual sin próxima dosis calculada. Tratamientos identificados por ID, con presentación, concentración, unidad, pauta transcrita, pausa y fecha de fin opcionales. Las tomas conservan una instantánea de sus datos. Las anotaciones antiguas no se asocian por coincidencia de nombre. Se pueden corregir sin convertir unidades. Un posible registro repetido pide revisión, sin decidir si puede administrarse una dosis.
- Biberón: contexto de agua, leche de vaca y mezcla, basado en la edad en la fecha anotada. Se conserva la posibilidad de registrar lo que ocurrió.
- Pañales: mensajes específicos para blanco, rojo, negro y verde, sin diagnóstico por color ni falsa garantía por ausencia de aviso.
- Crecimiento: información opcional de nacimiento antes de término y semanas completas de gestación, editable en Ajustes. En esos perfiles se muestran las medidas sin comparación automática con curvas de término, también en el recuerdo exportado. Aviso confirmable de posibles errores de transcripción/unidad. Distinción de longitud tumbado y talla de pie; las medidas de pie no se comparan con la tabla de longitud tumbado.
- Alimentos: hora de ingesta opcional, momento de la observación y orientación ante una reacción actual. No se infiere tolerancia ni se propone reexposición.
- Vacunas: nombres reutilizables para nuevas administraciones, dosis, lote y centro opcionales. No se declara completada una pauta por tener una anotación.
- Sueño: acceso a los recordatorios de entorno seguro y aclaración de que el cronómetro es manual, no un monitor.
- Hitos y recuerdos: viajes, pendientes y objeto de apego pasan a ideas de recuerdos familiares; se conservan los registros antiguos. Acceso a información de comunicación y desarrollo.
- Mamá: sin objetivo automático de agua; las preferencias ya elegidas se conservan. Acceso al apoyo emocional sin esperar un número de días.
- Notas: fuente opcional para indicaciones transcritas, distinguidas de una receta verificada.
- Mis avisos: límites de puntualidad y entrega de Android visibles; no se presentan como sistema de administración médica.

## Academia

Cuatro fichas nuevas, con contenido incluido en la app y fuentes externas para ampliar: fiebre, preparación de fórmula, conservación de leche extraída y cuidado desde el primer diente. Se refuerzan las guías de alimentación, prematuridad/desarrollo y salud materna. Las sugerencias por edad cronológica no se muestran para perfiles indicados como prematuros. Todas las guías siguen siendo consultables.

Se identifica la revisión documental y la ausencia de validación clínica por un pediatra. No se añade un diagnóstico automático, una calculadora de medicación ni una escala de salud mental.

Las fuentes están enlazadas en los datos de cada ficha. Para contenidos nuevos se consultaron NHS, CDC, OMS, AAP y MedlinePlus. Las fuentes y criterios iniciales están en `revision-seguridad-pediatrica-2026-11-01.md`.

## Resumen para consulta

Disponible en Notas para el pediatra y Agenda médica. Selección del periodo y de medidas, tratamientos/tomas anotadas, alimentación, observaciones, pañales, sueño, vacunas y notas. Preguntas adicionales opcionales. Selección inicial limitada a medidas y notas.

Se prepara una vista previa antes de habilitar el guardado. La exportación usa esa vista revisada, no vuelve a añadir datos automáticamente. Se filtran perfil, fecha y datos futuros; los fallos de lectura no se ocultan. El documento indica su origen familiar, posible falta de registros y que no es un informe médico. No incluye horóscopo ni contenido del recuerdo social. Los textos largos continúan en otras páginas; se limita el tamaño para evitar exportaciones excesivas.

No se añade servidor, cuenta o subida automática. La exportación utiliza el mecanismo existente de guardado local. Los campos nuevos se conservan en las copias cifradas existentes.

## Descubrir

- Catálogo español existente de 120 ideas, con orden editorial estable y orden alfabético opcional.
- Entrada con colecciones por necesidad: paseo, juego y persona cuidadora.
- Búsqueda sin distinguir tildes; filtros por categoría y carga gradual de tarjetas.
- Guardados locales, sin perfilado del bebé ni analítica de navegación añadida. Incluidos en copia y restauración; errores de lectura visibles y sin sobrescritura automática.
- Tarjetas y fichas con ilustración de categoría, criterios para comparar y llamada visible a Amazon. Se representan categorías, no fotografías de modelos concretos.
- **Se conservan exactamente las búsquedas existentes y la etiqueta `100bcb-21`, por indicación expresa del usuario.** Los botones dicen «Buscar en Amazon» y se explica que los resultados pueden ofrecer otros modelos. No se sustituyen por enlaces a ASIN concretos.
- Afiliación identificada, sin descuentos, valoraciones, precios, certificaciones o disponibilidad inventados. No se restablecen los productos retirados en la revisión de seguridad anterior.
- Atrás cierra la ficha y conserva los filtros; la ficha tiene foco controlado y acción inferior visible.

La atribución de ventas y la situación de la cuenta no se han comprobado: no se ha accedido a Amazon Afiliados ni se han realizado compras. Amazon contempla un procedimiento específico para aplicaciones móviles; su estado se comprueba en la cuenta correspondiente, sin que este cambio de interfaz lo conceda. [Ayuda oficial sobre aplicaciones](https://afiliados.amazon.es/help/node/topic/GQZMCDD9PB7CXV7N), [identificación como afiliado](https://afiliados.amazon.es/help/operating/agreement/).

## Verificación

- 134 pruebas automatizadas superadas y comprobación de tipos sin errores; se volverán a ejecutar si la revisión visual requiere nuevos ajustes.
- Pruebas añadidas de identidad de tratamientos, duplicados, compatibilidad antigua, datos de prematuridad, límites de edad en fechas de registro, avisos de transcripción, selección/aislamiento de datos del resumen, paginación y escape de texto, guardados y preservación exacta de búsquedas/etiquetas.
- Revisión visual local a 390 × 844 y comprobación de anchura a 320 × 640 sin desbordamiento horizontal del catálogo.
- Búsqueda de «cojin lactancia», guardado y persistencia tras recarga, ficha y regreso a resultados.
- Perfil ficticio «Perfil de prueba», nacido antes de término, con 32 semanas anotadas. Una entrada de 3500 kg pide revisión; 6,5 kg se guarda tras corregirla. Ningún dato corresponde a un bebé real.
- Tratamiento ficticio sin dosis inventada; anotación manual y nueva anotación próxima con confirmación requerida.
- Nueva guía de fiebre abierta y fuentes visibles.
- Resumen de consulta preparado y PDF descargado con datos ficticios. Se verificaron cabecera, referencias y JPEG interno; su contenido se inspeccionó visualmente. Archivo generado en `C:\Users\Pablo\Downloads\nanapp-consulta-2026-11-01.pdf` (141 670 bytes).
- Capturas en `output/ui/`: inicio y catálogo de Descubrir, ficha de producto y vista previa del resumen. La sesión local de prueba conserva su perfil ficticio; no se ejecutó ningún borrado de datos reales.
- Pendiente de autorización para compilar: comprobación de navegación Atrás, guardado nativo y presentación con insets reales en el Pixel. No se ha afirmado que estas verificaciones web sustituyan la prueba Android ni la revisión clínica humana.
