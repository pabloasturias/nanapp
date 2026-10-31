# Herramientas, volumen y propuesta para Academia

31 de octubre de 2026. Cambios de desarrollo; no se compila ni se sincroniza una APK.

## Aplicado

- Herramientas abre con sus tarjetas directamente. Se elimina el buscador y la fila permanente de categorías. El único botón de filtros abre categorías y, dentro de un desplegable, la selección de herramientas visibles. Elegir categoría cierra el panel y muestra los resultados. Se conservan todos los registros y las preferencias de visibilidad.
- Los 16 sonidos y el alias de compatibilidad tienen 8 dB más de amplitud disponible. No cambia su composición, duración, espectro, ritmo ni continuidad del bucle. Se mantiene margen de pico: máximo interpolado medido 0,803789, por debajo de la saturación digital.
- Una curva compartida por Android y la vista web compensa ese aumento hasta el 40% del control, conservando el nivel anterior en el tramo suave y el ajuste inicial habitual. Por encima se abre progresivamente el nuevo margen. El 100% llega al nuevo máximo; silencio sigue siendo silencio. La interfaz y los ajustes personales conservan sus porcentajes originales. No se modifica el volumen multimedia del dispositivo.
- En Academia cada guía muestra su propio título en la cabecera y se recupera al recargar. Las rutas desconocidas no abren un detalle vacío. Se suavizan dos textos de presentación que culpabilizaban a la madre: salud mental y señales de cansancio.

## Verificación

95 pruebas automáticas aprobadas, incluidas las ondas realmente entregadas, continuidad, espectros, picos, correspondencia de hashes y subida de nivel. Se añade comprobación del tramo bajo, continuidad/monotonía de la curva y pruebas de los dos reproductores para iniciar, cambiar volumen, silenciar, recuperar sonido y aplicar un ajuste personal. Comprobación de tipos aprobada.

Revisión en navegador a 390 × 844: no aparece el buscador ni se reserva su espacio; las tarjetas están visibles al entrar. Abrir filtros y elegir Cuidados deja solo ese grupo y cierra el panel. Se comprueban el título y el texto de salud mental dentro de Academia. Captura: `output/ui/nanapp-herramientas-directas-2026-10-31.png`.

Las mediciones describen los archivos y la ganancia digital; no son una medición del nivel sonoro en el Pixel, que depende de su altavoz, salida y volumen multimedia. La escucha en Android se comprobará tras la siguiente compilación que solicite el usuario.

## Academia: propuesta para el siguiente desarrollo

### Prioridad 1: coherencia con Nanapp y confianza

La biblioteca actual contiene diez temas, pero empieza por disruptores endocrinos y no tiene una guía propia de nanas. Pondría primero «Elegir vuestra nana» y «Comprender sus descansos», después «Su historia y sus primeras veces» y «Un espacio para ti». Alimentación, porteo y primeros auxilios seguirían accesibles como consultas complementarias.

Antes de ampliar instrucciones sanitarias, revisaría los contenidos heredados de sueño, salud mental, atragantamiento y RCP con fuentes actuales. Hay afirmaciones tajantes sobre edades y ciclos, y expresiones que pueden añadir presión. Esta entrega no constituye esa revisión clínica completa.

### Prioridad 2: lecturas que resuelvan una duda

Cada guía debería abrir con un resumen breve, tres ideas principales y un ejemplo cotidiano. La ampliación, las fuentes y sus fechas de revisión irían al final. Los apartados se abrirían de forma independiente para consultar sin perder la lectura anterior.

Propuestas de nuevos artículos:

1. **Elegir vuestra nana.** Qué diferencia los sonidos del catálogo, cómo escuchar una muestra, ajustar volumen/temporizador y guardar una combinación. Sin prometer que un sonido funcione para todos los bebés.
2. **Una rutina que se parece a vosotros.** Una secuencia familiar flexible, turnos entre cuidadores y uso práctico del temporizador. Sin presentar una duración obligatoria del descanso.
3. **Cómo leer lo que has anotado.** Qué registros incluye cada resumen, qué días no tienen datos y qué preguntas preparar para la consulta. Enlaces a Crecimiento, Sueño y Notas; no interpretar un dato aislado como diagnóstico.
4. **Las primeras veces que no quieres olvidar.** Ideas para anotar un hito: fecha, qué pasó, quién estaba y qué sentiste. Acceso directo a Hitos y a Su historia mes a mes.
5. **También hay sitio para ti.** Pedir ayuda concreta, repartir tareas y registrar cómo te sientes, con un tono que acompañe y recursos profesionales apropiados cuando corresponda.

### Prioridad 3: experiencia de lectura

Guardar favoritos y continuar donde lo dejaste en el dispositivo; tamaño de texto cómodo; ejemplos desplegables; botones que lleven a la herramienta relacionada; lectura sin conexión. No añadir premios por leer ni avisos que hagan sentir que la crianza es una lista de tareas por completar.

Para sueño seguro utilizaría fuentes primarias como NICHD: https://safetosleep.nichd.nih.gov/reduce-risk/safe-sleep-environment. El enlace se ha consultado para la propuesta; no implica que todos los contenidos heredados de Academia se hayan contrastado con esa fuente.

Texto de bienvenida propuesto: «Un poco de calma, ideas para vuestro día y un lugar para tus preguntas. Elige lo que os sirva y vuelve cuando lo necesites».
