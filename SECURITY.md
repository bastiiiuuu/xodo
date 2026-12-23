# Seguridad

La vista previa no es una barrera de acceso y no debe contener datos privados. No se han implementado todavía autenticación, autorización, almacenamiento privado ni protección de operaciones. No se deben habilitar fotografías personales ni publicar una versión que afirme proporcionar privacidad hasta completar y verificar las políticas del servidor. Nunca introducir claves privilegiadas en el cliente o el repositorio.

La migración inicial de solicitudes en `supabase/migrations` está en desarrollo y solo se ha ejecutado en PGlite con roles de prueba. No constituye una solución de autenticación ni está verificada para producción. Los roles deben asignarse mediante un operador privilegiado y nunca por una interfaz cliente.

La interfaz privada experimental se habilita solo con una variable de compilación explícita. La autenticación por contraseña no sustituye los requisitos pendientes de invitación y PIN; no habilitarla en producción hasta finalizar la revisión de seguridad y verificar el backend real.

El flujo experimental de imágenes usa una reserva de ruta y un bucket privado, pero las pruebas de Storage son simuladas. Los metadatos MIME y el tamaño no comprueban el contenido real; faltan validación y procesamiento confiables de archivos, revisión de eliminación de metadatos y pruebas contra Supabase Storage antes de usar información privada. Las URL firmadas son credenciales temporales de acceso: cualquiera que las posea puede usarlas hasta su vencimiento.

El PIN de cuatro dígitos es una interacción adicional posterior a Supabase Auth. Su verificación SQL limita intentos y almacena solo un hash, pero el desbloqueo de interfaz no es una frontera de autorización: los permisos reales son Auth y RLS. Una cuenta de destinataria autenticada puede llamar a las API sin pasar por la interfaz del PIN. Falta la vinculación inicial de alta entropía, revisar el mecanismo en un servidor real y probar concurrencia antes de producción.

La invitación experimental se entrega como secreto en un fragmento de URL y solo se almacena un digest en la base. Cualquier persona con el enlace y una cuenta confirmada puede intentar vincularse; el operador debe controlar el registro de cuentas, verificar la identidad y compartirlo por un canal privado. Revisar que ningún proxy, herramienta de observabilidad o registro guarde cuerpos de las RPC de emisión/canje o el enlace. Falta verificar concurrencia y seguridad en Supabase real.

Las suscripciones push y sus claves se tratan como credenciales privadas y no tienen lectura directa desde el cliente. La validación de destino en SQL no sustituye la validación y restricciones de red del futuro emisor: no hay un emisor desplegado ni probado. No registrar valores de suscripción, endpoints o claves en logs.

El futuro emisor push debe revalidar los destinos y restringir la red de salida, autenticar la invocación, mantener la clave VAPID privada solo en servidor y no registrar endpoints ni claves. La cola usa concesiones limitadas y puede repetir un envío si el proceso cae después de la aceptación del proveedor y antes de confirmar el resultado. No existe garantía de entrega exactamente una vez.

El emisor experimental usa `@supabase/server` con autenticación de clave secreta y `web-push`; ambas versiones y dependencias están fijadas en el lockfile de Deno. La función rechaza el modo `ECE_KEYLOG=1` antes de cargar la biblioteca. Restringir acceso a secretos, logs y red de salida; no utilizar una clave secreta en el frontend. La verificación real de autenticación y transporte está pendiente.
