# Auditoría visual de Xodó

## Construcción de la introducción

En Chromium a 390 × 844 inspeccioné las vistas al 0, 25, 50, 75 y 100 %. La primera versión comenzaba a retirar los marcos demasiado pronto. Al 50 % la cuerda se transparentaba por encima de los paisajes y al 75 % el texto perdía legibilidad. Extendí la pausa y concentré la salida en seis unidades de la secuencia.

Revisé las capturas corregidas al 50 y 75 % en WebKit a 390 × 844. Las pinzas se alinean con las cuerdas durante la pausa y el texto conserva más contraste. Las imágenes de prueba son paisajes SVG. Falta comprobar fotos sintéticas en el recorrido privado. Evidencia local en Documents/Codex/Xodo-Audit/intro-webkit.

Las pruebas de tests/e2e/story.spec.ts cubren el retroceso al 25 %, opacidad final de los doce marcos y cuerdas, navegación a inicio y presentación sin transformaciones con movimiento reducido. Pendientes las demás dimensiones, pantallas, rondas y dispositivos reales.

## Cupones ilustrados

Chromium a 390 × 844. Inspeccioné los cupones 001, 007, 015, 021, 025 y 030. El recorte circular difuminaba las orejas y los bordes del picnic. Amplié la máscara y reforcé la textura de la lámina. Evidencia en Documents/Codex/Xodo-Audit/art-v1.

WebKit a 390 × 844. La prueba de matriz pasaba pero el reverso aparecía reflejado en los anversos 007 y 015. Usar visibility con demora impedía transferir el foco. Sincronizar opacity con el giro y conservar inert y aria-hidden permitió el cambio de foco y Escape. Inspeccioné el anverso corregido 007 y el reverso 001 en Documents/Codex/Xodo-Audit/art-webkit. El recorte de la captura del reverso excluye parte del borde ampliado. Falta revisar el contorno en contexto.

## Bienvenida y PIN

Chromium, 390 × 844. Revisé la bienvenida con el regalo, el teclado con un indicador lleno y el mensaje de intento fallido. La primera captura del teclado coincidía con la transición de entrada. Ahora se espera opacidad completa. Tras el error quedaba un rastro dorado en los indicadores durante 140 ms, por lo que se eliminó la transición al vaciarlos en ese estado. Evidencia previa a este último ajuste en Documents/Codex/Xodo-Audit/access.

La prueba de recorrido usa un servidor simulado. Chromium comprueba los botones y WebKit el reintento con teclado. Ambas rutas conservan la llamada de verificación remota. Falta validar los límites reales con cuentas aisladas.

## Inicio, colección privada y secreto

Chromium, 390 × 844. Revisé las capturas recipient-start, recipient-done y secret-locked en Documents/Codex/Xodo-Audit/home. El avatar queda entero, con la estrella accesible, y el cupón 004 conserva la lámina y el estado completado tras limitar los estilos genéricos de botones. El marco blanco del inicio contiene un PNG sintético de un píxel. Falta probar el encuadre con imágenes de distintas proporciones.

El cupón 031 muestra progreso sin leer el contenido bloqueado en la prueba simulada. La prueba de navegación confirma que el reverso del 004 dirige al filtro del álbum 004 y muestra el estado vacío. Los permisos del servidor requieren validación independiente.

## Matriz de revisión del recorrido

Ejecutar npx playwright test -c playwright.audit.config.ts y después node scripts/visual-sheets.mjs RUTA antes de iniciar otra suite. Se usaron Chromium y WebKit con 428 × 926, 390 × 844, 360 × 800, 800 × 1280, 1280 × 800 y 1920 × 1080. Las cuentas, la música, la API y el almacenamiento se simularon. El regalo se sirvió como imagen de prueba del almacenamiento.

1. Construcción. 10 de 12 recorridos pasaron. En Chromium 800 y WebKit 428 la apertura del álbum falló. Las imágenes mostraron un reverso al límite de la pantalla y el reproductor superpuesto a la acción en móvil.
2. Auditoría. Se centró el reverso cuando quedaba fuera del área útil, se retiró su inclinación y se añadió una prueba de impacto con elementFromPoint. Pasaron 7 de 12. WebKit todavía desplazaba el contenido al interactuar con los enlaces internos o al mover el puntero.
3. Pulido. Se separó el foco de los cambios de fragmento de URL y se comprobó el reflejo con dos posiciones reales de ratón sin el desplazamiento automático de hover. Pasaron 12 de 12. Sin errores de página ni desbordamiento horizontal detectados en las capturas. Se verificó el acceso al álbum y el envío con reintento idempotente. Se inspeccionaron doce hojas de contacto de quince imágenes cada una en Documents/Codex/Xodo-Audit/matrix3. Incluyen bienvenida, PIN, espera y error, inicio, cinco posiciones del relato, colección, reflejo de pizza completada, reverso, flores y secreto bloqueado. En las pantallas grandes de Chromium el arte privado de cafetería aún estaba cargando en la captura de colección. La prueba de permisos retira las imágenes ante un error de la biblioteca y tras salir.

## Rendimiento local

Con npm run build y node scripts/measure-intro.mjs se midieron 180 intervalos requestAnimationFrame por motor durante el desplazamiento de la historia pública a 390 × 844. Al omitir la textura fija de ruido en la historia y limitar las cuerdas al ancho visible con margen, WebKit pasó de 34 ms de mediana y 47 ms en el percentil 95 a 17 y 32 ms. Los intervalos superiores a 33,4 ms bajaron de 93 a 6. Chromium pasó de 16,7 y 16,7 ms a 16,7 y 16,8 ms, sin intervalos superiores a 33,4 ms. Son dos muestras locales sin interfaz gráfica. No miden la presentación física en pantalla ni garantizan una frecuencia en iPhone o Android.

## Contacto en cupones

En 360 × 800, Chromium y WebKit pasaron los cuatro escenarios de `tests/e2e/touch.spec.ts` con movimiento estándar y reducido. Playwright simula los toques para girar y volver. Los eventos sintéticos de arrastre y cancelación verifican el cambio de luz, el límite de inclinación de 5° horizontal y 4,5° vertical y la restauración del reflejo. Se comprobó también el bloqueo del foco en la cara oculta. Queda pendiente la sensación del gesto en dispositivos físicos.

## Estados de canje

En Chromium y WebKit con datos simulados se comprobaron los sellos de disponible, confirmado, cambio pendiente y completado, y el cambio a solicitado tras reintentar una solicitud. Solo el disponible ofreció elegir fecha. La captura de WebKit del cupón 004 mostró el sello completo con margen y el icono de giro separado. La descripción abreviada de esa prueba pertenece al catálogo simulado.

## Cupón 031

Se inspeccionó el sello dorado sobre obsidiana en Chromium a 428 × 926 con 2 de 30 experiencias y en WebKit a 360 × 800 con el regalo simulado. El texto y el cierre caben en pantalla. El recorrido comprueba que no se solicita el contenido mientras está bloqueado, cierra durante una lectura pendiente y vuelve a abrir con una lectura nueva. La captura del regalo espera a la opacidad final. Estos datos son sintéticos.

## Cuarta ronda de revisión

Pasaron 12 recorridos en Chromium y WebKit con los seis tamaños. Las hojas de matrix4 incluyen 19 estados por combinación, con el regalo abierto, avisos, cita enfocada y selector del álbum. Se inspeccionaron muestras de móvil, tablet y escritorio. En Chromium a 360 px se detectaron un aviso duplicado y un selector de álbum que solo mostraba el número. Se corrigieron ambos, se ampliaron los botones de avisos a 44 px de alto y se repitieron WebKit a 360 px y Chromium a 428 px. Las nuevas capturas muestran el nombre de la experiencia y el horario de recordatorios. La revisión usa datos simulados.

## Intervalos de la introducción en compilación de prueba

Con `npx playwright test -c playwright.device.config.ts --workers=1` y 180 intervalos a 390 × 844, Chromium registró 16,7 ms de mediana y 16,8 ms de P95. WebKit registró 29 y 36 ms respectivamente. No se alcanzó el objetivo de 16,7 ms en este WebKit. Una prueba con capas adicionales dio 28 y 34 ms, una diferencia insuficiente para justificar su consumo de memoria. La versión conserva el CSS anterior. La prueba comprobó que la muestra local no solicitó datos externos ni registró un service worker. Faltan medidas físicas según DEPLOYMENT.md.

## Marcos de invierno

Se sustituyó la cabaña repetida por doce ilustraciones originales. Se revisaron las tres escenas a 360 × 800 en WebKit. [Muestra del segundo grupo](docs/preview/story-winter.jpg). Chromium y WebKit verificaron doce dibujos distintos y al menos un 95 % visible de cada marco en su escena. La prueba privada en Chromium mostró una fotografía autorizada simulada y once ilustraciones. Las medianas de escritorio se mantuvieron en 16,7 ms y 29 ms respectivamente.

## Primera medición comunicada desde un iPhone

En la muestra pública local, el propietario informó de un área de 428 × 821 píxeles CSS, mediana de 17,0 ms y percentil 95 de 17,0 ms durante la introducción. La prueba recoge 180 intervalos entre callbacks de requestAnimationFrame. La mediana equivale a unos 59 intervalos por segundo en esta pasada. No mide la presentación de cada cuadro en pantalla. El modelo exacto y la versión de iOS no se han confirmado.

Se añadió 428 × 821 al conjunto de tamaños, conservando 428 × 926. Pasaron ambos recorridos adicionales de Playwright con datos simulados. Se inspeccionaron las 19 vistas por motor en las dos hojas de contacto. Se comprobó que el botón del reverso admite interacción y que no aparece desbordamiento horizontal. Estas capturas no proceden del teléfono.

El propietario confirmó en el mismo iPhone que el desplazamiento en ambos sentidos, la entrada al catálogo, el giro del cupón y la vuelta al anverso funcionaron con fluidez y sin recortes en la muestra pública.

## Giro de tablet con un cupón abierto

En Chromium, al pasar de 800 × 1280 a 1280 × 800 con el cupón 024 abierto, el botón Volver quedó fuera del área táctil. El cambio de ancho ahora recoloca la tarjeta si mantiene el foco y sale del área útil. La prueba de ida y vuelta pasó en Chromium y WebKit. Comprueba la interactividad del centro del botón, el foco y al menos un 95 % de la tarjeta visible, sin desplazamiento automático de Playwright en las comprobaciones. Pendiente de confirmación en tablet física.

## Mediciones comunicadas desde la tablet

| Área visible | Mediana | P95 |
|---|---:|---:|
| 880 × 1307 | 11,8 ms | 56,3 ms |
| 1408 × 779 | 11,2 ms | 33,3 ms |

La muestra pública registró intervalos típicos cortos, con pausas más largas en vertical. Se añadieron ambos tamaños a Playwright. El propietario aplazó las comprobaciones físicas adicionales de la tablet hasta después del regalo. Quedan sin verificar el giro de cupones en la tablet y el efecto físico de la preparación anticipada de las capas.
Pasaron los cuatro recorridos de Chromium y WebKit en ambos tamaños. Se revisaron las hojas de Chromium vertical y WebKit horizontal. Las fotos pasan de dos filas a una y el reverso conserva el acceso al álbum. Las comprobaciones simuladas no demuestran una mejora de los intervalos físicos.

## Aviso real en Windows

La captura aportada por el propietario muestra el aviso de Microsoft Edge en la esquina inferior derecha con el icono, el nombre de Xodó y el texto genérico completo. La tarjeta del sistema no reproduce el tipo de evento visible dentro del panel privado. El texto anterior del panel seguía indicando que el envío estaba desactivado. Se actualizó al habilitar la tarea periódica. La captura permanece fuera del repositorio.

## Entrada de entrega
Se inspeccionaron la portada, el diálogo y el inicio de sesión en WebKit a 428 × 821. La portada y el diálogo tienen una sola acción principal sin acceso a la demostración. Tras detectar que el texto de ayuda quedaba junto al botón de acceso, se amplió el botón y se separó y centró la ayuda. La comprobación de avisos en iPhone se basa en la confirmación del propietario, no en WebKit.

## Revisión de Nochebuena

La apertura espera la confirmación del servidor y respeta el movimiento reducido. El panel permite previsualizar la historia y los cupones sin canjearlos. En móvil, la nota musical despliega los controles desde la barra inferior. El álbum conserva las fotos y agrupa la carga bajo «Añadir fotografías». Se comprobaron los flujos con datos simulados en Chromium y WebKit, con revisión visual a 360, 428, 880 y 1408 píxeles de ancho.
