# Seguridad

La aplicación publicada tiene una interfaz privada experimental. Auth y RLS son las fronteras de autorización; la vista previa y el PIN de cuatro dígitos no protegen por sí solos los datos. El PIN se verifica después del inicio de sesión y limita intentos, pero una cuenta autenticada puede llamar a las API sin pasar por esa pantalla.

Las migraciones están aplicadas en Supabase y las tablas públicas tienen RLS activado. Se han probado varias operaciones con cuentas temporales y Storage real, además de pruebas locales. Estas comprobaciones no constituyen una auditoría completa: faltan pruebas de concurrencia, dispositivos físicos y revisión de todos los permisos antes de usar fotografías o información sensible.

Los buckets de imágenes y audio son privados. El navegador convierte las imágenes a JPEG antes de subirlas, pero los metadatos MIME y el tamaño declarados no prueban el contenido binario frente a un cliente distinto. Faltan validación confiable del contenido y comprobación de metadatos y formatos en dispositivos reales. Las URL firmadas son credenciales temporales: cualquier persona que las posea puede usarlas hasta su vencimiento.

La invitación es un enlace de un solo uso que debe compartirse por un canal privado. Cualquier persona que lo posea y tenga una cuenta confirmada puede intentar vincularse; comprueba la identidad antes de compartirlo. Evita registrar el enlace o los cuerpos de las llamadas de emisión y canje. El registro público de cuentas está deshabilitado en Supabase; las cuentas se crean mediante administración. El SMTP predeterminado no entrega correos a direcciones externas al equipo de la organización.

El asesor de Supabase identificó una función de plataforma ejecutable por usuarios anónimos y varias funciones SECURITY DEFINER ejecutables por usuarios autenticados. Las RPC previstas para el cliente comprueban permisos, pero se necesita revisar cada aviso y sus efectos en el proyecto real.

Web Push permanece experimental: su función de envío está desplegada, pero no tiene claves VAPID ni programación, y no se han probado proveedores o dispositivos reales. Una prueba GET confirmó que rechaza accesos sin credencial y reconoce la autenticación de servicio sin enviar avisos. Las suscripciones, claves y enlaces de acceso no deben registrarse. Una entrega aceptada por el proveedor puede repetirse si falla la confirmación posterior.

El repositorio y GitHub Pages son públicos por elección del usuario. Nunca incluyas contraseñas, claves privilegiadas, enlaces de invitación, fotografías personales ni contenido secreto en el repositorio o en el artefacto de Pages. La clave publicable de Supabase no es una clave de servicio y no sustituye a RLS.
