# Xodó · Entrega a Damari

La [página de Xodó](https://bastiiiuuu.github.io/xodo/) usa acceso privado. El propietario confirmó la recepción de un aviso genérico en iPhone desde la aplicación instalada. Supabase registró dos imágenes en la introducción durante la prueba y luego se comprobó que la biblioteca y el almacenamiento de imágenes estaban vacíos. El diseño incluye ilustraciones propias cuando no hay fotos. La revisión adicional en tablet se aplazó hasta después del regalo.

Al entregar el regalo, abre el panel de administración y selecciona **Invitación privada → Crear enlace privado**. Copia el enlace de un solo uso y entrégalo personalmente junto con las instrucciones de acceso. Caduca en 24 horas. Generar otro revoca el anterior. No envíes datos de acceso al repositorio ni los incluyas en la URL. Damari abre su enlace, inicia sesión, cambia la contraseña temporal y vincula la cuenta. El PIN se introduce dentro del espacio privado.

El [PR de rediseño](https://github.com/bastiiiuuu/xodo/pull/1) ya se integró. La referencia pre-dreamy-glass-2abb5f5 conserva la versión anterior. Para restaurar solo la interfaz, crear una rama desde esa referencia y revisar la compatibilidad con el servidor antes de integrar y publicar. No revertir datos ni migraciones.

## Historial de verificación

## Ver la vista previa en este computador

1. Abre una terminal en la carpeta del proyecto.
2. Ejecuta `npm ci` y después `npm run dev`.
3. Abre la dirección local que muestra la terminal y pulsa «Ver vista previa del diseño». Esa vista no necesita contraseña y usa paisajes ilustrados y personajes originales.

Para comprobar el proyecto ejecuta `npm run build`, `npm run lint`, `npm run test` y `npm run test:e2e`. El seguimiento de los resultados y las pruebas pendientes está en [TASKS.md](TASKS.md).

## Qué está preparado

La beta privada incluye código para inicio de sesión con Supabase, invitación, PIN, introducción, 30 experiencias, calendario, solicitudes, panel administrativo, fotografías, música, notificaciones internas y momento secreto. Está habilitada en el despliegue actual y desactivada por defecto en nuevas ejecuciones del workflow. Las 19 migraciones y el catálogo de 30 experiencias se aplicaron al proyecto remoto Xodó. Algunas pruebas con cuentas temporales y Storage real pasaron; faltan más pruebas integrales.

Hay una PWA preparada para mostrar un aviso cuando no hay conexión y un workflow manual que publicó la vista previa en GitHub Pages. La función de Web Push está desplegada para pruebas de autenticación, con las claves VAPID configuradas. El programador de Supabase está activo. No se incluyen fotografías personales ni música comercial.

## Antes de usarlo con datos reales

1. Comprobar Auth, roles, RLS, Storage privado y la función de envío con cuentas y datos de prueba. Las migraciones y el catálogo ya están en Supabase, pero estas verificaciones integrales no se han hecho todavía.
2. Revisar la seguridad de cargas y contenido multimedia, y probar el flujo completo con cuentas de prueba. El MIME y el tamaño declarados no verifican por sí solos el contenido de un archivo; HEIC depende del dispositivo y no se ha probado en iPhone.
3. Configurar personalmente una cuenta administrativa, el PIN, la invitación y el contenido secreto. El PIN es una interacción adicional: la privacidad depende de la cuenta y de RLS. El enlace de invitación es una credencial de un solo uso que debe compartirse por un canal privado.
4. Probar las solicitudes, fotografías, audio y notificaciones en iPhone y Android reales, y revisar accesibilidad. Para push faltan claves de servidor, programación y pruebas con los proveedores.
5. Solo después de esas verificaciones, configurar el despliegue y comprobar la URL final. Consulta [DEPLOYMENT.md](DEPLOYMENT.md). Nunca pongas claves privilegiadas o fotos privadas en GitHub.

La interfaz experimental contiene controles para subir imágenes y audio desde el navegador, pero **no los uses con archivos personales todavía**: no se han validado contra Storage real. Cuando el sistema esté listo, el administrador podrá seleccionar imágenes desde su teléfono y una pista propia o autorizada; las ilustraciones de personajes siguen pendientes de recursos autorizados o reemplazables.

## Instalación y QR

En un iPhone compatible, abre la vista previa HTTPS en Safari y usa Compartir → Añadir a pantalla de inicio. La instalación física y Web Push en iPhone aún no se han probado. Genera el QR de entrega solo después de confirmar la URL definitiva y completar la aplicación privada; por ahora no existe uno.

Consulta [SECURITY.md](SECURITY.md) para los límites de seguridad y [TASKS.md](TASKS.md) para los trabajos pendientes. La función push no está configurada ni programada. Los recordatorios internos están programados y su primera ejecución terminó correctamente, aunque aún falta probar una cita real.

La configuración playwright.production.config.ts compila una beta aislada bajo /xodo/ con Supabase simulado. Ejecutar `npx playwright test -c playwright.production.config.ts`. Pasaron 22 pruebas. En WebKit, el service worker impedía interceptar el dominio ficticio y fallaron 10 pruebas iniciales. Solo en esa simulación se bloquea su registro. El service worker se prueba activo por separado con playwright.pwa.config.ts, con cuatro comprobaciones superadas en Chromium y WebKit. La compilación simulada nunca se publica.

## Primer acceso por invitación

El administrador configura el PIN por separado y entrega en privado los datos de acceso. Al entrar con el enlace, la destinataria puede reemplazar la contraseña temporal antes de canjear la invitación. Si ya usa su propia contraseña, puede indicarlo y continuar. Esta elección es voluntaria y no demuestra una rotación obligatoria en Supabase. Tras cambiar la contraseña hay que usar la nueva aunque el enlace venza antes de completar la vinculación. Ambas rutas se probaron en Chromium y WebKit con autenticación simulada.

## Renovación de la biblioteca

La biblioteca solicita enlaces de 60 segundos por grupos de hasta 50 rutas publicadas. Cada respuesta se asocia por ruta, independientemente de su posición. En Chromium y WebKit con Storage simulado, 51 fotografías requirieron dos solicitudes de firma. Se verificó que una denegación individual al renovar cierra el visor de la fotografía afectada y conserva las otras. La [prueba aislada de GitHub](https://github.com/bastiiiuuu/xodo/actions/runs/51503295554/job/159166835214) verificó con Supabase local una solicitud con una foto publicada y una ruta ausente. Solo la foto recibió enlace y su descarga coincidió byte a byte con la imagen sintética. La instancia se descartó correctamente.

En la [ejecución aislada de Supabase](https://github.com/bastiiiuuu/xodo/actions/runs/51504109331/job/159169524195) pasaron las seis pruebas SQL de álbum, avatar, PIN y medios, cola push, recordatorios y permisos. El registro confirma la reversión y limpieza de la instancia. La entrega a un proveedor externo queda fuera del alcance de esa prueba.

Con la beta push habilitada, la vista de Safari móvil explica cómo [añadir Xodó a la pantalla de inicio](https://support.apple.com/es-es/guide/iphone/iphea86e5236/27/ios/27). Se verificaron tres escenarios simulados en Chromium, incluidos el navegador de iPhone sin petición de permisos y la app instalada con registro voluntario. La entrega física permanece pendiente.

El primer ensayo físico de la introducción pública en iPhone dio 17,0 ms de mediana y P95 a 428 × 821. Sigue pendiente validar el acceso privado, los avisos reales y la tablet Samsung. La medición de Safari no acredita las pruebas privadas ni la instalación PWA.

El propietario comunicó mediciones de la tablet en ambas orientaciones y aplazó el resto de las pruebas físicas de ese dispositivo hasta después de la entrega. Esta revisión pendiente se conserva como seguimiento posterior al regalo.

El registro de avisos comprueba la ruta de Xodó y el archivo sw.js activo. Pasaron los cinco escenarios simulados en Chromium, incluidos dos con un servicio ajeno. La entrega real sigue pendiente.

Chromium recibió un mensaje sintético mediante CDP en el sw.js del build bajo /xodo/. Se interceptó showNotification para verificar todos los campos enviados al sistema. No se observó la pantalla de bloqueo ni se usó un proveedor de entrega real.

## Prueba física de avisos y baja

Microsoft Edge en Windows mostró el aviso genérico de Xodó después de registrar el navegador local. El usuario confirmó la baja. La base quedó sin suscripciones ni trabajos. La suscripción es específica del navegador y origen. En la página publicada volver a registrarse desde Notificaciones. En iPhone entrar desde el icono de pantalla de inicio. Se confirmó después la recepción en iPhone desde el sitio publicado.

## Revisión de Nochebuena

La apertura espera la confirmación del servidor y respeta el movimiento reducido. El panel permite previsualizar la historia y los cupones sin canjearlos. En móvil, la nota musical despliega los controles desde la barra inferior. El álbum conserva las fotos y agrupa la carga bajo «Añadir fotografías». Se comprobaron los flujos con datos simulados en Chromium y WebKit, con revisión visual a 360, 428, 880 y 1408 píxeles de ancho.
