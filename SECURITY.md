# Seguridad

La aplicación publicada tiene una interfaz privada experimental. Auth y RLS son las fronteras de autorización; la vista previa y el PIN de cuatro dígitos no protegen por sí solos los datos. El PIN se verifica después del inicio de sesión y limita intentos, pero una cuenta autenticada puede llamar a las API sin pasar por esa pantalla.

Las migraciones están aplicadas en Supabase y las tablas públicas tienen RLS activado. Se han probado varias operaciones con cuentas temporales y Storage real, además de pruebas locales. Estas comprobaciones no constituyen una auditoría completa: faltan pruebas de concurrencia, dispositivos físicos y revisión de todos los permisos antes de usar fotografías o información sensible.

Los buckets de imágenes y audio son privados. El navegador convierte las imágenes a JPEG antes de subirlas, pero los metadatos MIME y el tamaño declarados no prueban el contenido binario frente a un cliente distinto. Faltan validación confiable del contenido y comprobación de metadatos y formatos en dispositivos reales. Las URL firmadas son credenciales temporales: cualquier persona que las posea puede usarlas hasta su vencimiento.

La invitación es un enlace de un solo uso que debe compartirse por un canal privado. Cualquier persona que lo posea y tenga una cuenta confirmada puede intentar vincularse; comprueba la identidad antes de compartirlo. Evita registrar el enlace o los cuerpos de las llamadas de emisión y canje. El registro público de cuentas está deshabilitado en Supabase; las cuentas se crean mediante administración. El SMTP predeterminado no entrega correos a direcciones externas al equipo de la organización.

El asesor de Supabase identificó una función de plataforma ejecutable por usuarios anónimos y varias funciones SECURITY DEFINER ejecutables por usuarios autenticados. Las RPC previstas para el cliente comprueban permisos, pero se necesita revisar cada aviso y sus efectos en el proyecto real.

Web Push permanece experimental: su función de envío está desplegada, pero no tiene claves VAPID ni programación, y no se han probado proveedores o dispositivos reales. Una prueba GET confirmó que rechaza accesos sin credencial y reconoce la autenticación de servicio sin enviar avisos. Las suscripciones, claves y enlaces de acceso no deben registrarse. Una entrega aceptada por el proveedor puede repetirse si falla la confirmación posterior.

El repositorio y GitHub Pages son públicos por elección del usuario. Nunca incluyas contraseñas, claves privilegiadas, enlaces de invitación, fotografías personales ni contenido secreto en el repositorio o en el artefacto de Pages. La clave publicable de Supabase no es una clave de servicio y no sustituye a RLS.

## Comprobación del acceso en el proyecto vinculado

La prueba remota de supabase/tests/remote-pin-media-smoke.sql usa una única transacción con identidades de prueba. Solo es aplicable antes de asignar el rol de destinataria y configurar el PIN. Se ejecutó completa con reversión confirmada. Una consulta independiente posterior encontró cero perfiles de destinataria, cero PIN, cero archivos de prueba en media_assets y cero intentos de la cuenta sintética.

Se comprobó que el quinto error bloquea durante quince minutos, que el código correcto durante el bloqueo se rechaza y que se acepta al simular la expiración en la fila de prueba. La destinataria no pudo consultar la tabla del PIN ni modificarlo. Descubrir la estrella sin completar las experiencias no autorizó la lectura del regalo. Una identidad sin rol no vio los metadatos de fotos y la destinataria solo vio la muestra publicada. No se subieron archivos. La descarga por URL firmada, la expiración efectiva del enlace y el acceso con sesiones reales siguen pendientes.

La consulta de catálogo encontró RLS habilitado en todas las tablas públicas. El único procedimiento con privilegios del propietario ejecutable por anon fue rls_auto_enable(), de tipo event_trigger. El PIN es una interacción adicional tras Auth. Las políticas de acceso se basan en identidad y rol, no en haber introducido el PIN.

## Pruebas remotas de citas e invitación

Se ejecutaron remote-rls-smoke.sql y remote-reminder-smoke.sql en el proyecto vinculado con identidades sintéticas, dentro de transacciones revertidas. Los dos archivos devolvieron fixtures_rolled_back verdadero. Se validaron emisión, canje y rechazo de reutilización de la invitación, lectura del catálogo por rol y denegación a una cuenta sin rol. La prueba insertó solicitudes de prueba directamente porque la apertura del canje depende de la fecha. Comprueba las funciones de confirmación, propuesta, rechazo, aceptación, cancelación y completado. El servidor rechazó tanto completar una experiencia futura como aceptar la propuesta propia.

Se verificaron los dos plazos de recordatorio, la cancelación de los trabajos antiguos y la ausencia de duplicados por destinatario al procesarlos dos veces. Se adelantó únicamente el vencimiento de los trabajos sintéticos. No se enviaron mensajes externos. También se comprobó que tras completar los treinta cupones todavía se necesita descubrir la estrella para leer la recompensa sintética. Las pruebas SQL no verifican por sí solas las sesiones HTTP de Auth, el almacenamiento ni las notificaciones Web Push.

## Prueba remota de la cola Web Push

La transacción remote-push-queue.sql devolvió fixtures_rolled_back verdadero. Se verificó el registro idempotente de una suscripción sintética, la reserva exclusiva por el servicio, el reintento diferido un minuto y la baja tras simular un destino caducado. No hubo llamadas a proveedores. La prueba del navegador cubre permiso denegado, registro fallido y baja local fallida tras la retirada en servidor. No se ha verificado la entrega real.

## Privacidad del navegador

El HTML compilado incluye una política CSP y omite el encabezado Referer. Las fuentes y los scripts se sirven desde el sitio. La beta privada añade el origen HTTPS de Supabase para conexiones, imágenes y multimedia. La política permite estilos en línea para las animaciones. La etiqueta meta no proporciona protección contra la inclusión del sitio en marcos externos.

## Regreso desde segundo plano

La interfaz de la destinataria vuelve al PIN tras cinco minutos con el documento oculto o al recibir pagehide. Al regresar se comprueba también la hora por si el navegador suspendió los temporizadores. El bloqueo desmonta la interfaz privada y puede descartar cambios de formularios sin guardar. La sesión de Supabase sigue activa y los enlaces firmados conservan su vencimiento. Para terminar la sesión se debe usar Salir. El bloqueo no garantiza que el sistema operativo oculte las miniaturas de aplicaciones recientes.

Se simuló el regreso tras diez segundos y tras más de cinco minutos en Chromium y WebKit, incluido el desbloqueo posterior con PIN. Falta validar suspensión y restauración reales en ambos teléfonos.

## Cierre interrumpido

Salir desmonta la vista privada antes de esperar la respuesta de Supabase. Si el cierre falla, Xodó avisa de que la sesión puede seguir activa y permite reintentar. Cuando el almacenamiento local está disponible, la marca xodo:signout-pending conserva ese aviso al volver a entrar y lo comunica a las otras pestañas abiertas. Contiene únicamente el indicador 1. La marca no revoca la sesión ni sustituye la autorización del servidor. Si el navegador bloquea el almacenamiento, el aviso puede perderse al recargar.

## Comprobación de audio al seleccionar

Antes de reservar una pista, Xodó comprueba el tipo admitido, el tamaño y que el navegador pueda cargar metadatos con duración positiva y sin dimensiones de vídeo. No reproduce el archivo. Chromium y WebKit rechazaron texto etiquetado como MP3 antes de reservar almacenamiento. El caso de reintento usa metadatos simulados. Este filtro local no garantiza la integridad de todos los fotogramas ni sustituye la verificación de bytes de un cliente ajeno a la aplicación.
