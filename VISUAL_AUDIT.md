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
