# Xodó — seguimiento

## Rediseño en revisión

- [x] Rama independiente y PR en borrador con capturas de prueba. Se conserva la versión desplegada.
- [x] Bienvenida, PIN con teclado, historia reversible, treinta ilustraciones originales y giro de dos caras.
- [x] Navegación privada, avatar opcional por sesión, sustitución de arte desde administración y acceso del cupón al álbum.
- [x] Prueba transaccional del bloqueo del PIN, permisos de metadatos y secreto bloqueado en Supabase. Ver SECURITY.md.
- [ ] Cerrar la auditoría visual y comprobar el rendimiento en los dispositivos de destino.
- [ ] Comprobar con cuentas aisladas la sesión real, invitación, imágenes, enlaces firmados y entrega Web Push. Ver DEPLOYMENT.md.
- [ ] Completar configuración personal, revisar el paquete definitivo y comprobar Pages solo después de cumplir las condiciones de lanzamiento.

## Historial de la primera fase

Los apartados siguientes documentan el estado de cada iteración en su momento. Para el estado de entrega actual, consultar HANDOFF.md.

### Implementado en la primera fase
- [x] Base React, Vite y TypeScript estricto; catálogo de 30 experiencias con condiciones y filtrado.
- [x] Primera versión visual adaptable, vista previa explícita, introducción y detalle de experiencias.
- [x] El acceso real está cerrado hasta disponer de autenticación y políticas en servidor.
- [x] Build de producción inicial.

## Pendiente imprescindible
- [ ] Autenticación real, invitación, PIN verificado en servidor y límites de intentos.
- [ ] Migraciones, RLS y funciones transaccionales; comprobarlas en Supabase antes de conectar datos privados.
- [ ] Solicitudes, calendario, administración, almacenamiento privado, álbum y gestor multimedia.
- [ ] Introducción con fotografías configurables y animación vinculada al scroll; audio opcional.
- [ ] PWA, notificaciones, secretos, personalización, CI y despliegue.
- [ ] Pruebas completas en navegadores y dispositivos; auditoría de seguridad.

## Bloqueos y límites
- No se ha comprobado acceso administrativo a Supabase. Las claves publicables no autorizan operaciones administrativas.
- La vista previa es estática y no autentica, guarda solicitudes ni protege datos; no está lista para entregar como producto final.
- No se han aportado fotos, música ni licencias de personajes. La ilustración actual es original y abstracta.

## Verificación de esta fase
- `npm run build`: correcto.
- `npm run lint`: correcto.
- `npx vitest run`: 2 pruebas correctas.
- `npx playwright test`: 6 pruebas correctas en Chromium para los tamaños solicitados. Comprueban navegación de vista previa, catálogo, condiciones y desbordamiento horizontal; no prueban funcionalidades aún no implementadas.
- Sin pruebas en WebKit ni dispositivos físicos; pendiente revisión visual con capturas.

## Núcleo de datos — avance local
- [x] Migración SQL inicial para roles, 30 cupones, solicitudes y progreso, con RLS y acceso a las operaciones mediante funciones SQL autorizadas.
- [x] Datos iniciales reproducibles en `supabase/seed.sql`; regenerar con `node scripts/generate-seed.mjs`.
- [x] Pruebas PostgreSQL locales con PGlite: denegación de acceso, fecha de apertura, anticipación, idempotencia, transición de estados, cancelación y beneficio ilimitado.
- [ ] La migración no se ha aplicado a Supabase ni se ha probado con servicios de Auth, PostgREST o sesiones reales. Aún no existe UI conectada.
- [ ] Completar el modelo con consentimiento de reprogramación, acuerdo de anticipación reducida, notificaciones, gestión administrativa, acceso por invitación y protección del secreto. La migración es una base parcial y necesita revisión de seguridad antes de producción.

Última verificación: `npm run build` y `npm run lint` correctos; `npx vitest run` 7 pruebas correctas (2 de catálogo y 5 del núcleo SQL). Las pruebas SQL usan PGlite y un reloj de prueba sustituido únicamente en la copia de la migración durante el test; no equivalen a pruebas de integración con Supabase.

## Reprogramación y notificaciones internas — avance local
- [x] Una propuesta de fecha queda pendiente hasta que la otra persona la acepte; se puede rechazar y se conserva la fecha anterior mientras tanto.
- [x] El administrador solo puede completar una cita confirmada cuya fecha ya pasó.
- [x] Las solicitudes y cambios generan notificaciones internas en la misma transacción; cada miembro solo puede leer y marcar las suyas.
- [x] Pruebas PGlite de autorización, aceptación por la otra persona, protección de la fecha, notificaciones y lectura.
- [ ] Conectar estas operaciones a la interfaz y comprobarlas con Auth y PostgREST reales. Aún faltan recordatorios y Web Push; las notificaciones internas implementadas son solo infraestructura SQL.

Verificación de esta fase: `npm run test` (8 pruebas), `npm run build` y `npm run lint` pasaron; `npm audit --omit=dev` informó 0 vulnerabilidades en dependencias de producción. No se aplicaron migraciones a ningún servidor.

## Momento secreto — avance local
- [x] La tercera migración mantiene el contenido en una tabla sin acceso directo del cliente; solo un administrador puede configurarlo.
- [x] Una función de servidor exige descubrimiento y 30 experiencias completadas por la destinataria antes de devolverlo; el progreso no incluye el contenido.
- [x] Se registra el desbloqueo y una notificación interna al administrador, independientemente del orden de las dos condiciones.
- [x] Pruebas locales de acceso no autorizado, 29/30, ambos órdenes y ausencia de avisos duplicados.
- [ ] Falta implementar la interacción escondida y la pantalla final, integrar Supabase y verificar el comportamiento concurrente en PostgreSQL real. La lógica local no constituye una auditoría de seguridad ni una prueba de integración.

Verificación de esta fase: `npm run test` (11 pruebas), `npm run build` y `npm run lint` pasaron. La migración no se ha desplegado.

## Interfaz privada de pruebas — avance local
- [x] Preparada una interfaz experimental con Supabase Auth por correo y contraseña, comprobación del rol en servidor, catálogo, solicitudes, confirmación, propuestas de fecha, cancelación, finalización, avisos internos y edición del contenido secreto por administrador.
- [x] Las horas introducidas se interpretan en `America/Santiago` con rechazo de horas ambiguas o inexistentes. Los datos y operaciones siguen sujetos a las políticas y funciones SQL.
- [x] La interfaz está desactivada por defecto; requiere explícitamente `VITE_ENABLE_PRIVATE_BETA=true` y variables públicas de Supabase. No se han puesto credenciales en el proyecto.
- [x] Playwright comprobó con respuesta de red simulada que una contraseña rechazada no concede acceso. Las pruebas unitarias comprueban fechas y reglas SQL locales.
- [ ] No se ha probado el inicio de sesión exitoso ni el flujo completo contra Supabase Auth/PostgREST. Faltan el PIN verificado en servidor, la invitación, la configuración y auditoría de producción y otras secciones imprescindibles. No habilitar la beta para datos personales.

Verificación de esta fase: build y 13 pruebas unitarias/SQL correctas; un test Playwright de inicio rechazado correcto con red simulada. La beta también compiló con valores ficticios de configuración. No se ha conectado ni migrado el proyecto Supabase real.

## Introducción cinematográfica — avance local
- [x] Tres escenas de desplazamiento natural con doce espacios visuales, cuerdas y pinzas, frases breves y movimiento sincronizado mediante GSAP/ScrollTrigger.
- [x] Movimiento desactivado con `prefers-reduced-motion`; carga diferida de la secuencia y selección de recursos con orden manual y deduplicación.
- [x] Revisión visual de una captura de Chromium a 390 × 844 y pruebas de navegación, doce espacios, movimiento reducido y ausencia de desbordamiento horizontal en esa escena.
- [ ] Aún son marcadores abstractos: el gestor multimedia, las URL privadas firmadas, las fotos reales y la persistencia de primera visita no están conectados. Falta probar Safari/iPhone físico y el resto de tamaños en las escenas completas.

Verificación: build y lint correctos; 14 pruebas unitarias/SQL y 8 pruebas Playwright Chromium de la vista previa pasaron. Tras corregir advertencias de lint en la interfaz experimental, pasó también la prueba de acceso rechazado con red simulada.

## Fotografías privadas — avance local experimental
- [x] Migración de bucket privado de imágenes, reservas por usuario, acceso mediante RLS, publicación tras comprobar metadatos del objeto y eliminación mediante la API de Storage antes de retirar el registro.
- [x] Interfaz beta para seleccionar varias imágenes, convertirlas localmente a JPEG reducido, detectar duplicados exactos por hash y visualizar mediante URL firmadas de 60 segundos. La destinataria solo puede reservar fotos de una experiencia completada.
- [x] Pruebas SQL con Storage simulado: roles, rutas no reservadas, metadatos inconsistentes, visibilidad, duplicados y autorización de eliminación.
- [ ] No se ha probado la carga real, la estructura de metadatos de Storage, las URL firmadas ni el procesamiento en iPhone. No se ha desplegado la migración. El tamaño y tipo declarados no son una inspección fiable del contenido binario por servidor; falta procesamiento y validación seguros de archivos, pruebas de metadatos GPS y revisión de seguridad antes de usar fotos reales.
- [ ] Faltan recuperación/limpieza de cargas pendientes, miniaturas reales, control de cuotas, edición, orden, galería ampliada, integración con las escenas, música y el resto del gestor. HEIC no está soportado.

Verificación: build predeterminado y de beta con configuración ficticia, lint y 17 pruebas unitarias/SQL correctos; el test Playwright de contraseña rechazada sigue pasando. Las pruebas de Storage usan tablas simuladas en PGlite, no el servicio real. Las URL firmadas son enlaces portadores válidos hasta expirar; no se debe compartir su contenido.

## Edición del catálogo — avance local experimental
- [x] El administrador puede modificar nombre, descripción, categoría y anticipación desde la interfaz beta.
- [x] Función SQL con validación, control optimista de revisión y auditoría sin guardar los textos modificados. No permite cambiar el carácter ilimitado del cupón 21.
- [x] Pruebas SQL de permisos, validación y conflictos; prueba de interfaz con respuestas de Auth y PostgREST simuladas.
- [ ] Migración, permisos, sesión y formulario aún no probados contra Supabase real. No está listo para producción y el resto del panel sigue pendiente.

Verificación: 20 pruebas unitarias/SQL, build y lint correctos; 2 pruebas Playwright de la interfaz privada con red simulada correctas.

## Recuperación y álbum experimental — avance local
- [x] La interfaz beta permite intentar publicar una carga pendiente o descartarla, ampliar imágenes, descargar una copia autorizada y editar descripción y orden.
- [x] Una nueva función SQL valida los permisos y la versión de los metadatos; registra cambios sin guardar descripciones en auditoría.
- [x] Pruebas locales de permisos y conflictos en PGlite y prueba de recuperación/edición en Chromium con Storage y Auth simulados.
- [ ] No se ha probado la subida, descarga, recuperación ni expiración de URL con Supabase real ni en iPhone; la visualización ampliada todavía necesita revisión de accesibilidad y gestión completa de foco. No habilitar para fotos personales.

Verificación: `npm run test` (20 pruebas), build y lint correctos; 3 pruebas Playwright de la interfaz privada con red simulada pasaron. La sexta migración no se ha aplicado a ningún servidor.

## PWA y preparación de GitHub Pages
- [x] Manifest, iconos propios PNG/SVG, icono para Apple, service worker y aviso de falta de conexión.
- [x] El service worker solo almacena el aviso estático; no almacena en Cache Storage respuestas privadas ni archivos multimedia. La app requiere red para funcionar.
- [x] Ruta base configurable y workflow manual para compilar una vista previa pública en Pages, con la beta privada desactivada. CI y acciones con SHA fijado.
- [x] Playwright Chromium comprobó el manifest, el service worker bajo `/xodo/`, su única entrada de caché y el aviso sin conexión.
- [ ] No se ha publicado ningún sitio ni verificado una URL. Falta probar instalación física en iPhone/Android, WebKit y Web Push; la PWA todavía no funciona completamente sin conexión.

Verificación: 20 pruebas unitarias/SQL, build y lint correctos; prueba PWA en Chromium correcta tras compilar con base `/xodo/`. El workflow de GitHub no se ha ejecutado en un repositorio real.

## Historia privada conectada — avance local
- [x] La interfaz beta consulta las imágenes publicadas de la sección de introducción, evita duplicados por hash y solicita URL firmadas de 10 minutos; la vista previa pública continúa con marcadores.
- [x] La preferencia de primera visita se guarda en el servidor y permite repetir la historia; un error al guardarla se comunica y no se presenta como éxito.
- [x] Pruebas locales de autorización e idempotencia de la preferencia y pruebas Chromium con Auth, PostgREST y Storage simulados, incluyendo fallo al guardar y repetición.
- [ ] No se ha aplicado la migración ni verificado la integración con Supabase real o dispositivos físicos. Las URL no se renuevan durante una historia abierta más de 10 minutos; faltan renovación, revisión de seguridad, PIN e invitación antes de usar fotografías personales.

Verificación: build y lint correctos; 21 pruebas unitarias/SQL y 4 pruebas Playwright de la interfaz privada con red simulada pasaron. No hay despliegue real.

## Inicio de la destinataria — avance local
- [x] Inicio visual para Damari con progreso, próxima cita confirmada, accesos a solicitudes y recuerdos, y cuenta regresiva para la próxima Navidad según `America/Santiago`.
- [x] El progreso procede de una función SQL que cuenta experiencias completadas de la destinataria; una solicitud no cuenta como experiencia y el cupón ilimitado solo aporta una.
- [x] Pruebas de fechas en el cambio de Navidad y año bisiesto, permisos y conteo SQL; prueba de interfaz con respuestas simuladas y revisión visual en Chromium a 390 × 844.
- [ ] La interfaz sigue siendo beta y depende de autenticación, migraciones y datos reales aún no verificados. Faltan el catálogo visual privado completo, el calendario, PIN/invitación, personalización y pruebas en dispositivos físicos.

Verificación: build y lint correctos, 24 pruebas unitarias/SQL y 4 pruebas Playwright privadas con red simulada; no se desplegó la migración de progreso.

## Colección privada — avance local
- [x] Tarjetas filtrables de las experiencias configuradas, con detalle, condiciones y acceso a la elección de fecha.
- [x] La novena migración calcula desde el servidor los estados bloqueado, disponible, solicitado, confirmado, reprogramado y completado; el cupón ilimitado puede volver a estar disponible sin sumar progreso adicional.
- [x] Pruebas SQL de los estados, fecha de apertura y autorización; prueba Chromium con datos y red simulados de selección, bloqueo de una cita ya confirmada y elección de un cupón disponible.
- [ ] Faltan pruebas con Supabase real, ilustraciones autorizadas/personalizables, calendario completo y validación de accesibilidad en dispositivos. La beta permanece desactivada por defecto.

Verificación: build y lint correctos, 24 pruebas unitarias/SQL y 4 pruebas Playwright privadas con red simulada pasaron. La migración de estados no se ha aplicado.

## PIN de interacción — avance local
- [x] Teclado de cuatro dígitos después de iniciar sesión con Supabase Auth, sin código incorporado en el frontend ni en el repositorio.
- [x] El administrador puede configurar el PIN; la base lo almacena con hash y sal mediante pgcrypto. La verificación serializa intentos por cuenta y bloquea durante 15 minutos tras cinco fallos.
- [x] Pruebas locales de roles, formato, almacenamiento, intentos, bloqueo y desbloqueo; Playwright probó PIN incorrecto y correcto con respuestas simuladas.
- [ ] La migración no se ha aplicado ni verificado con Supabase real. Faltan la invitación/vinculación inicial de alta entropía, pruebas de concurrencia y revisión de seguridad; el PIN solo controla la interacción visual y NO autoriza datos ni reemplaza la sesión y RLS. La beta sigue desactivada por defecto.

Verificación: build y lint correctos; 26 pruebas unitarias/SQL y 4 pruebas Playwright de la interfaz privada con red simulada pasaron. El código definitivo se configura personalmente en el panel tras la preparación del backend, nunca en archivos públicos.

## Vinculación por invitación — avance local
- [x] El administrador puede generar un enlace aleatorio de un solo uso con vigencia de 24 horas; generar otro revoca el anterior. No se envían mensajes automáticamente.
- [x] El canje exige una sesión autenticada y correo confirmado, limita intentos por cuenta y vincula como máximo una destinataria. La base almacena solo un digest del token.
- [x] El token viaja en el fragmento del enlace, se elimina de la barra al iniciar la aplicación y se mantiene solo en memoria hasta canjearlo. Si se recarga antes de canjearlo, hay que volver a abrir el enlace original.
- [x] Pruebas PGlite de permisos, expiración, revocación, bloqueo y uso único; prueba Chromium del canje con Auth/PostgREST simulados.
- [ ] Falta verificar el flujo, la confirmación de correo, permisos, concurrencia y registro de solicitudes en Supabase real. Limitar el registro de cuentas y evitar logs con cuerpos de RPC antes de producción. Cualquiera que posea el enlace y una cuenta confirmada podría usarlo: compartirlo únicamente por un canal privado y comprobar la identidad.

Verificación: build y lint correctos; 29 pruebas unitarias/SQL y 5 pruebas Playwright privadas con red simulada. La undécima migración no se ha aplicado y la beta sigue desactivada.

## Calendario de citas — avance local
- [x] Vista mensual para ambas cuentas con navegación por meses, selección de días y detalles de solicitudes, citas confirmadas y propuestas pendientes.
- [x] Las fechas se agrupan en `America/Santiago`; una propuesta se presenta separada de la fecha anterior y no se muestra como confirmada.
- [x] Pruebas unitarias de medianoche, cambio de zona estacional y límites de mes; prueba Chromium con respuestas simuladas de fecha confirmada, propuesta y navegación. Captura móvil revisada.
- [ ] Faltan pruebas de accesibilidad completas, Safari/iPhone físico y validación con sesiones y datos reales de Supabase. El calendario es una vista; las confirmaciones y cambios siguen en el listado de solicitudes.

Verificación: 32 pruebas unitarias/SQL, build y lint correctos; 5 pruebas Playwright privadas con red simulada pasaron.

## Interacción del momento secreto — avance local
- [x] La destinataria puede descubrir una estrella discreta; antes de completar los 30 momentos se muestra el progreso sin solicitar el contenido final.
- [x] Tras el desbloqueo informado por el servidor, la interfaz solicita el contenido privado y lo muestra en un diálogo dorado. El texto se renderiza como texto, no como HTML.
- [x] Prueba Chromium con red simulada verifica que no se llama a la lectura antes del desbloqueo y que sí se llama después; las pruebas SQL anteriores cubren ambas condiciones y la notificación interna.
- [ ] Faltan animación y música especiales, pruebas con Supabase real y accesibilidad/dispositivos físicos. El contenido definitivo aún debe configurarlo el administrador y no se incluye en el repositorio.

Verificación: 32 pruebas unitarias/SQL y 5 pruebas privadas Playwright con red simulada pasaron; build y lint correctos. La beta sigue desactivada y no se ha desplegado el backend.

## Recordatorios internos — avance local
- [x] La confirmación de una cita crea trabajos internos de 24 y 2 horas para ambas cuentas. Una propuesta, cancelación o cambio invalida los trabajos pendientes anteriores; una nueva confirmación crea los correspondientes a la nueva fecha.
- [x] El procesador confiable entrega avisos internos de forma transaccional, evita duplicados, descarta trabajos posteriores a la cita y respeta preferencias independientes. El cliente no puede ejecutar el procesador.
- [x] Pruebas PGlite de permisos, programación, reprogramación, duplicados, avisos tardíos y preferencias; prueba Chromium de la preferencia y reversión ante error con red simulada.
- [ ] La migración y el procesador no están desplegados ni programados en Supabase. Falta verificar concurrencia y funcionamiento real, definir la retención de ejecuciones de Cron y completar Web Push. La interfaz puede actualizarse manualmente para consultar avisos nuevos.

Verificación: build y lint correctos; 36 pruebas unitarias/SQL y 5 pruebas privadas Playwright con red simulada. El script de programación es manual y no se ha ejecutado.

## Suscripciones Web Push — avance local experimental
- [x] Registro y retirada por dispositivo, autorización por cuenta, datos de suscripción en tabla privada y validación limitada de proveedores de destino. El permiso se solicita solo tras una acción explícita.
- [x] El service worker ignora el contenido recibido y muestra un aviso genérico; al pulsarlo abre únicamente el ámbito de Xodó.
- [x] Pruebas SQL de aislamiento, validación y propiedad; prueba Chromium con APIs de Push y red simuladas; prueba del service worker y prueba PWA bajo subdirectorio.
- [ ] No existe todavía un emisor ni cola de entrega push: registrar un dispositivo no hace que se envíen avisos. La opción está desactivada por defecto y requiere `VITE_ENABLE_PUSH_BETA` y una clave VAPID pública solo para pruebas. No hay clave privada configurada ni se ha aplicado la migración.
- [ ] Faltan emisor y claves backend, reintentos, expiración, verificación de destinos en el emisor, pruebas con servicios reales y dispositivos físicos. No habilitar la función en producción todavía.

Verificación: build y lint correctos; 40 pruebas unitarias/SQL; una prueba Chromium de registro con APIs simuladas y la prueba PWA de subdirectorio pasaron. No se han enviado notificaciones reales.

## Cola de entrega push — avance local
- [x] Una notificación interna crea un trabajo por suscripción autorizada y habilitada; la cola conserva estados y códigos de error acotados sin registrar direcciones o claves en el historial de errores.
- [x] Solo `service_role` puede reclamar y finalizar trabajos; hay concesiones temporales, hasta cinco intentos, espera creciente, caducidad de suscripciones y cancelación de recordatorios obsoletos. El administrador puede consultar y reprogramar fallos.
- [x] Pruebas PGlite de permisos, concesiones, reintentos, vencimiento, cancelación y suscripción caducada; prueba Chromium del panel con respuestas simuladas.
- [ ] Todavía no existe un emisor de red ni se han configurado claves VAPID privadas. No se ha desplegado ni probado concurrencia con PostgreSQL real o proveedores push. La función sigue desactivada y no envía mensajes reales.
- [ ] La entrega es como mínimo una vez: si un proveedor acepta un mensaje y el proceso cae antes de confirmarlo, un reintento puede generar un duplicado. La cola evita duplicaciones normales, pero no puede garantizar entrega exactamente una vez a un proveedor externo.

Verificación: build y lint correctos; 45 pruebas unitarias/SQL y 5 pruebas privadas Playwright con red simulada pasaron.

## Emisor Web Push — avance local experimental
- [x] Función Edge `push-dispatch` preparada para llamadas entre servicios mediante autenticación de clave secreta de Supabase. Reclama un lote reducido, verifica el destino de nuevo, envía sin contenido privado y confirma resultados sanitizados.
- [x] Usa `web-push` fijado y configuración VAPID exclusivamente de backend. Rechaza el modo de registro de claves de una dependencia; ni claves, endpoints, respuestas del proveedor ni cuerpos se registran en el código de la función.
- [x] Pruebas con dependencias inyectadas de destinos, errores, concesiones y respuestas sin secretos; `deno check` y una prueba local de preparación de petición sin red pasaron con lockfile congelado.
- [ ] No se ha desplegado la función ni probado la autenticación, compatibilidad del runtime de Supabase, proveedores, envío real o iPhone. No hay claves VAPID reales ni un programador del emisor configurado. El emisor permanece desactivado en la aplicación.
- [ ] El tiempo de espera de la biblioteca limita inactividad del socket, no la duración total; y un fallo tras aceptación del proveedor puede duplicar un aviso. Se usa TTL de cinco minutos y los reintentos para 429 aún no interpretan `Retry-After`. Revisar estos límites y controles de red antes de producción.

Verificación: 49 pruebas unitarias/SQL; build, lint, chequeo Deno y 1 prueba de compatibilidad Deno sin red correctos. No se han enviado notificaciones reales.

## Música opcional — avance local en curso
- [x] Migración para pista privada y preferencias individuales; controles experimentales de carga, selección, volumen y silencio. No se incluyen pistas comerciales ni reproducción automática.
- [x] Pruebas SQL locales de permisos, visibilidad y preferencias; build y lint correctos, 52 pruebas unitarias/SQL pasaron.
- [ ] Pendiente probar carga y reproducción en navegador y dispositivos, continuidad entre introducción e inicio, renovación de URL, validación real de archivos y Storage. Migración no aplicada; no subir contenido personal ni activar beta para producción.

Prueba adicional de música: Chromium con reproducción y servicios simulados comprobó que no hay inicio automático, que el usuario puede iniciar y silenciar, y que el reproductor permanece activo al pasar de la introducción al inicio. Se manejó el error de renovación de la URL firmada. Sigue pendiente reproducir un archivo real, probar Safari/iPhone y verificar Storage y seguridad del contenido.

La prueba `tests/private/music.spec.ts` verificó en Chromium, con respuestas de Auth y Storage simuladas y un archivo ficticio, que una activación fallida queda pendiente y puede reintentarse. Build y lint pasan. Esto no demuestra que Supabase Storage acepte la carga real ni que el audio sea válido o reproducible; esas pruebas y la revisión de seguridad siguen pendientes.

Accesibilidad de galería: el visor ampliado usa ahora un diálogo modal nativo. En Chromium con Storage simulado se comprobó apertura por teclado, foco inicial, aislamiento del contenido de fondo, cierre con Escape y retorno del foco. Build y lint correctos; siguen pendientes pruebas con lectores de pantalla y Safari/iPhone.

## Verificación de migraciones en conjunto
- [x] Se aplicaron las 15 migraciones en orden sobre PGlite con esquemas simulados de Auth y Storage, y se ejecutó el seed dos veces sin duplicar cupones.
- [x] En esa misma base se probó vinculación por invitación, configuración y verificación de PIN, solicitud, confirmación y generación de cuatro recordatorios. Se comprobó RLS habilitado en tablas públicas, buckets privados y denegación de lectura anónima.
- [ ] PGlite y los esquemas simulados no reemplazan la CLI ni un proyecto Supabase real; faltan pruebas de servicios, permisos reales y concurrencia. En la prueba se sustituye el reloj para simular enero de 2027.

Verificación: 53 pruebas unitarias/SQL pasaron. No se aplicó ninguna migración al proyecto remoto.

Robustez multimedia: el gestor libera controles tras excepciones de red, evita mostrar errores internos de servicios y descarta respuestas de actualización obsoletas. Una prueba Chromium simuló una publicación interrumpida y comprobó que se puede reintentar. Build y lint correctos; no sustituye las pruebas de Storage real.

Solicitudes ante red interrumpida: se evita ejecutar dos operaciones simultáneas desde el panel, se liberan los controles tras excepciones y se conserva la clave de idempotencia al reintentar sin cambiar datos. Playwright simuló una respuesta perdida y comprobó que el segundo envío conserva exactamente la misma petición. La protección posterior a recargar la página depende de consultar el estado real del servidor y no está probada en Supabase.

Recuperación tras recargar: si falla la consulta de datos se descartan los estados de disponibilidad para impedir solicitudes basadas en información obsoleta. Una prueba Chromium simuló una solicitud guardada cuya respuesta se perdió y, tras recargar y volver a entrar, comprobó que aparece como solicitada sin un segundo envío. Sigue pendiente repetir la prueba con Supabase real.

Conexiones comprobadas: la búsqueda de repositorios accesibles en GitHub no devolvió un repositorio llamado Xodó; no se encontró CLI local de Supabase, Docker ni psql. No se realizaron cambios remotos. Se reescribió HANDOFF.md para eliminar información contradictoria y reflejar el estado actual.

Silencio guardado: el elemento de audio aplica la preferencia al montarse incluso si la URL de la pista llega después de los ajustes. Chromium verificó la carga diferida y el cambio de silencio con respuestas simuladas; pasaron las dos pruebas de música, build y lint. Sigue pendiente verificar reproducción y preferencias con Storage real y dispositivos físicos.

## Supabase remoto — preparación inicial
- Se aplicaron las 15 migraciones y el seed al proyecto Xodó autorizado. La consulta posterior confirmó 30 cupones, dos buckets privados, ninguna tabla pública sin RLS y ningún usuario Auth.
- El asesor de seguridad señala una función preexistente de Supabase accesible al rol anónimo y funciones SECURITY DEFINER accesibles a usuarios autenticados. Estas últimas incluyen RPC previstas para el cliente, pero requieren una revisión de autorización individual y pruebas reales; no se considera aprobado el acceso privado por este resultado.
- La función push no está desplegada; siguen pendientes cuentas, pruebas de Auth, RLS y Storage, seguridad de archivos, dispositivos y despliegue. GitHub Pages rechazó habilitar el repositorio privado con el plan actual.
- La prueba transaccional `supabase/tests/remote-rls-smoke.sql` pasó en PostgreSQL real: comprobó aislamiento anónimo, usuario sin vínculo, administrador y destinataria; los usuarios y roles de prueba se revirtieron y se confirmó que no quedaron registros. Esto no prueba Auth HTTP, Storage ni todas las funciones.
- Prueba HTTP real: tres cuentas temporales iniciaron sesión; se comprobaron el catálogo, la denegación al usuario sin vínculo, la subida privada de una imagen de prueba y su descarga por la destinataria tras publicarla. El usuario sin vínculo no pudo firmar el objeto. Se confirmó que usuarios, roles, metadatos y objeto de prueba quedaron eliminados. Persisten pendientes otros flujos y la validación del contenido subido.
- La prueba SQL remota amplió la cobertura con una solicitud temporal: la destinataria no pudo confirmarla, el administrador sí y se generaron cuatro recordatorios. La solicitud se insertó solo como dato transaccional porque el catálogo abre en 2027; no se probó aún la creación real mediante la RPC. Se confirmó que usuarios, solicitudes y trabajos volvieron a cero.
- La misma prueba transaccional verificó la emisión de una invitación, su canje por una cuenta confirmada y el rechazo de su reutilización. Se confirmó que no quedaron usuarios, invitaciones ni eventos de auditoría de la prueba. Aún falta comprobar el enlace completo desde la interfaz y el correo de confirmación.
- La prueba HTTP real ahora también inicia sesión como administrador y destinataria, emite y canjea la invitación y comprueba que una tercera cuenta no pueda reutilizarla. Se eliminaron los datos temporales y se verificó la limpieza. El script exige un proyecto sin roles ni invitaciones existentes; no debe ejecutarse sobre datos reales.
- Chromium con la interfaz local conectada a Supabase real abrió el enlace, retiró el token de la barra, inició sesión y vinculó la cuenta hasta llegar al PIN. Se confirmó la limpieza posterior. El correo de confirmación sigue sin probarse: las cuentas temporales se crearon ya confirmadas.
- Por elección del usuario, el repositorio se hizo público para habilitar GitHub Pages. Se publicó la vista previa en https://bastiiiuuu.github.io/xodo/ con la beta privada desactivada; Chromium confirmó HTTP 200 y la pantalla inicial. La aplicación privada todavía no está desplegada.
- La prueba real detectó que la configuración del PIN fallaba por la extensión `safeupdate` de Supabase. La migración 016 añadió un predicado explícito al borrado de intentos; se aplicó en remoto, pasaron 53 pruebas locales y Chromium verificó PIN incorrecto, PIN correcto y llegada a la introducción con Supabase real. Se eliminaron los datos temporales.
- Se creó una cuenta administradora y se habilitó expresamente la beta privada en GitHub Pages con URL y clave publicable de Supabase. Chromium confirmó que el formulario de inicio de sesión abre en la página publicada. No se han completado las pruebas de producción ni se deben subir fotografías personales todavía.
- Se configuró en Supabase la URL de redirección de GitHub Pages. El SMTP predeterminado solo envía a miembros del equipo de la organización; el usuario eligió crear manualmente la cuenta con una contraseña temporal, por lo que no se ofrece registro por correo hasta configurar SMTP propio.
- La opción de cambiar contraseña pasó una prueba de interfaz simulada y una prueba separada con una cuenta desechable en Supabase real: se cambió la contraseña y se inició sesión con la nueva. La cuenta de prueba se eliminó.
- Una prueba real generó un tono breve sin archivos personales, lo subió al bucket privado de audio, activó la pista y comprobó su decodificación y reproducción en Chromium mediante URL firmada. Se eliminaron la pista, el objeto y la cuenta temporal. Falta probar la reproducción desde la interfaz completa y en dispositivos físicos.
- El selector intenta abrir imágenes HEIC/HEIF cuando el dispositivo lo permite y ofrece instrucciones claras si no puede decodificarlas; todas se convierten a JPEG antes de subirlas. Chromium verificó el fallo controlado de un archivo no decodificable, build y lint pasaron. La compatibilidad real en iPhone y la seguridad del contenido siguen sin verificarse.
- Se desplegó `push-dispatch` en Supabase sin claves VAPID ni programación. Una prueba GET comprobó que las llamadas sin credencial o con clave pública se rechazan y que la clave secreta llega al manejador; no se enviaron notificaciones. La entrega real y los dispositivos siguen pendientes.
- Se habilitó pg_cron y se programó el procesador de recordatorios internos cada minuto. Su primera ejecución terminó correctamente; otra tarea retiene 14 días de registros solo de estas tareas. Falta probar con una cita real. Web Push sigue sin configurar.
- Una prueba transaccional en PostgreSQL real creó una cita ficticia, adelantó el vencimiento de sus recordatorios y verificó que se generaran avisos internos sin duplicados. Se revirtieron todos los datos de prueba. No sustituye una prueba de extremo a extremo con una cita real ni prueba Web Push.
- En Chromium, una imagen JPEG sintética con un marcador de metadatos se volvió a codificar antes de la subida y el marcador no apareció en el archivo enviado. Es una comprobación acotada: no demuestra la eliminación de todos los metadatos ni el comportamiento en iPhone.
- WebKit de Playwright en Windows pasó 8 pruebas de vista previa e historia y 9 de interfaz privada con servicios simulados, incluidas las imágenes. La prueba de metadatos inspecciona ahora el Blob antes de la petición porque Playwright no expone los bytes multipart en WebKit. No equivale a Safari ni a un iPhone físico.
- La introducción ahora permite continuar y volver a abrirla si la consulta o el guardado fallan por una excepción de red. Chromium y WebKit verificaron la salida y recuperación tras una respuesta interrumpida; build y lint pasaron.
- Se deshabilitó el registro público de cuentas en Supabase después de crear las cuentas previstas. Una cuenta temporal creada por administración aún pudo iniciar sesión y cambiar contraseña; se eliminó tras la prueba.
- La API real de Auth rechazó un intento de registro público con el código `signup_disabled`; el script de comprobación elimina la cuenta temporal si una regresión llegara a crearla.
- La galería renueva sus enlaces temporales antes de que caduquen y vuelve a intentar si falla la actualización. Chromium y WebKit comprobaron la renovación con reloj y Storage simulados; build y lint pasaron. Las pruebas en dispositivos físicos siguen pendientes.
- Al volver a una pestaña visible, la galería solicita de nuevo los enlaces para recuperarse si el navegador suspendió los temporizadores. Chromium y WebKit verificaron el evento de visibilidad simulado; falta comprobarlo en un teléfono real.
- La migración 017 genera un aviso interno al administrador cuando la destinataria publica una foto de una experiencia completada; repetir la publicación no duplica el aviso. Se verificó en PGlite y en una transacción revertida en Supabase real. Web Push sigue sin configurar.
- El gestor permite filtrar todas las fotografías, el álbum y cada experiencia que tiene imágenes. Pasaron pruebas Chromium y WebKit con datos simulados; aún faltan vista cronológica completa, portadas y pruebas físicas.
- El álbum permite ordenar por fecha de incorporación o por el orden elegido y muestra la fecha en horario de Santiago. Se probó en Chromium y WebKit con datos simulados; no se presenta la fecha de incorporación como fecha en que se tomó la foto.
- Personalización inicial: dos ilustraciones SVG originales (traje de tiburón y gatito), tres colores y gorro navideño. La migración 018 guarda la elección de la destinataria y fue aplicada en Supabase; pruebas SQL locales comprobaron permisos y persistencia sin alterar la preferencia de introducción. La interfaz se probó con red simulada en Chromium y WebKit. No son ilustraciones oficiales de personajes y faltan recursos reemplazables y accesorios desbloqueables.
- Una prueba transaccional en Supabase real confirmó que una cuenta sin vínculo no puede cambiar el avatar y que la destinataria puede guardar y recuperar sus opciones. Las cuentas temporales se revirtieron.
- El compañero guardado se muestra también en la pantalla principal. Se bloquea la edición hasta cargar las preferencias para evitar que una respuesta tardía sobrescriba la selección; Chromium y WebKit verificaron el cambio con servicios simulados.
- Cada experiencia puede tener una fotografía publicada marcada como portada. La migración 019 limita a una por experiencia y valida roles; se aplicó y probó transaccionalmente en Supabase. La selección y su indicador se probaron con Storage simulado en Chromium y WebKit. Falta usar esa portada en una vista visual de resumen por experiencia.
- Las portadas seleccionadas aparecen en un resumen horizontal del álbum; al pulsarlas se filtran los recuerdos de esa experiencia. Probado en Chromium y WebKit con respuestas simuladas; aún faltan pruebas en dispositivos físicos.
- Una imagen publicada en la sección Inicio aparece en la pantalla principal de la destinataria mediante URL firmada. Se evita elegir una imagen con el mismo hash que otra de la introducción; la prueba WebKit usó datos simulados y comprobó ese caso. Falta validar con fotografías reales y dispositivos físicos.

## Verificación de citas y carga múltiple

Las diez pruebas privadas de Playwright pasaron en Chromium y WebKit con API simulada. La prueba de administración comprueba la confirmación, propuesta, aceptación, rechazo, cancelación y cierre de citas pasadas. Tras añadir progreso y detección de duplicados se repitieron las dos pruebas multimedia en cada motor. Cubren selección múltiple, misma imagen con otro nombre, conflicto de unicidad del servidor, JPEG ilegible, eliminación de metadatos y recuperación de una carga pendiente. La cámara, HEIC y la selección en dispositivos reales siguen pendientes.

## Integración aislada de Supabase

- [x] [GitHub Actions, 78b57f5](https://github.com/bastiiiuuu/xodo/actions/runs/51503295554/job/159166835214) inició Auth, Postgres y Storage en un runner desechable, aplicó las migraciones y cargó el catálogo. Chromium recorrió la invitación y el PIN. Se probaron los permisos de las fotos pendientes y publicadas y la firma por lotes. El trabajo eliminó su instancia temporal. Se ejecuta en PR y por solicitud manual.
- [ ] Confirmar primer acceso real y selección de fotos desde los dispositivos físicos.

- [x] iPhone físico, muestra pública a 428 × 821. El propietario confirmó desplazamiento reversible, acceso al catálogo y giro de ida y vuelta sin recortes. Mediana y P95 de 17,0 ms.
- [x] Mediciones de tablet en ambas orientaciones. El propietario aplazó la revisión física adicional hasta después del regalo.
- [ ] Funciones privadas de iPhone, incluida entrega de avisos con el dispositivo bloqueado.

### Verificación posterior de Web Push
- [x] Verificar las tres entradas de servidor, la coincidencia de la pública de GitHub y la clave publicable de la aplicación. Comprobar GET sin autorización y con servicio, POST sin trabajos y compilación privada con push.
- [ ] Confirmar recepción física y baja, activar el despacho periódico y comprobar la versión definitiva.

- [x] Recepción física en Windows y baja verificada. Corregidos los filtros para el servicio de Microsoft. La tarea xodo-push está activa y se comprobó una ejecución correcta. Una petición desde pg_net con cola vacía devolvió 200. Una petición anónima, una con clave pública y una con autorización inventada devolvieron 401.

## Entrega desde Pages
- [x] PR 1 integrado. Verificadas las huellas de 24 archivos del despliegue e8f0a39 y la carga pública con Chromium y WebKit.
- [x] El usuario confirmó un aviso en iPhone desde la aplicación instalada. La cola automática registró la aceptación por Apple. Se retiró el aviso de prueba. Dos imágenes de introducción llegaron al espacio privado y se comprobó después que no quedaban activos ni archivos de prueba.
- [x] La entrada del sitio privado ya no ofrece la demostración. El modo de demostración conserva pruebas independientes.
- [ ] Emitir la invitación de un solo uso en el momento de entrega personal. La revisión adicional de la tablet queda para después del regalo por decisión del propietario.

## Revisión de Nochebuena

La apertura espera la confirmación del servidor y respeta el movimiento reducido. El panel permite previsualizar la historia y los cupones sin canjearlos. En móvil, la nota musical despliega los controles desde la barra inferior. El álbum conserva las fotos y agrupa la carga bajo «Añadir fotografías». Se comprobaron los flujos con datos simulados en Chromium y WebKit, con revisión visual a 360, 428, 880 y 1408 píxeles de ancho.
