# Despliegue de vista previa

La aplicación todavía no está lista para datos privados. El workflow de Pages solo se ejecuta manualmente y permite habilitar expresamente la beta privada; el despliegue actual la tiene habilitada. GitHub Pages es público; no subas fotografías personales ni claves privadas al repositorio o al artefacto.

1. Crea o selecciona un repositorio de GitHub autorizado y sube el código sin archivos `.env.local` ni contenido personal.
2. En Settings → Pages, elige GitHub Actions como origen.
3. En Actions, ejecuta manualmente «Publicar vista previa en GitHub Pages». El workflow calcula la ruta base para el repositorio o el sitio de usuario/organización.
4. Comprueba el resultado en la URL que GitHub informe. La vista previa actual está en https://bastiiiuuu.github.io/xodo/; todavía no es la entrega privada definitiva.

Para ensayar un subdirectorio localmente en PowerShell: `$env:VITE_BASE_PATH='/xodo/'; npm run build; npm run preview -- --host 127.0.0.1` y abre la ruta `/xodo/` indicada por Vite. Una instalación PWA requiere HTTPS o localhost. En iPhone se utiliza Compartir → Añadir a pantalla de inicio; la instalación física y Web Push siguen sin probarse.

La página sin conexión solo informa de la falta de red; no muestra datos ni fotografías almacenados. El service worker únicamente guarda ese aviso estático. Hay código experimental para recordatorios y Web Push, pero no está activado ni probado en el proyecto real. Cualquier uso de un dominio personalizado, permisos de GitHub y configuración de Supabase requiere comprobar la configuración real antes de publicar.

## Recordatorios internos (programados)

La migración `202612230012_internal_reminders.sql` crea la cola y el procesador. En el proyecto Xodó se habilitó Supabase Cron y se ejecutó `supabase/operations/schedule_reminders.sql`. La tarea llama al procesador una vez por minuto; solo crea avisos dentro de la aplicación, no envía Web Push. El script se detiene si ya existe alguna de las dos tareas.

La primera ejecución de la tarea terminó correctamente; aún falta comprobar una cita real. Una segunda tarea limpia cada día los registros de estas dos tareas con más de 14 días, sin afectar otros trabajos. Consulta resultados y fallos en Supabase Cron: https://supabase.com/docs/guides/cron/quickstart.

## Emisor push y programación en Supabase

La función `push-dispatch` requiere las variables de servidor `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`; las tres están presentes. La clave privada nunca debe aparecer en Git, variables `VITE_` ni la aplicación cliente. `supabase/config.toml` desactiva la verificación JWT de plataforma porque el emisor valida una clave de servicio o consume una autorización de un solo uso emitida por el programador. Una prueba GET confirmó el rechazo de acceso anónimo y con clave pública, y la aceptación de la clave secreta sin enviar mensajes. La invocación manual con la cola vacía devolvió HTTP 200 sin trabajos ni errores de confirmación. El envío periódico está activo en Supabase.

Antes de considerar su activación, probar la autenticación de servicio, los límites de red saliente, la expiración de suscripciones y los reintentos con un proyecto y dispositivos de prueba. El aviso push no contiene texto privado. `ECE_KEYLOG` no debe habilitarse. La biblioteca aplica un timeout de inactividad de socket, no un límite total, y la entrega puede duplicarse tras una caída entre aceptación y confirmación.


## Activación controlada de Web Push

En el proyecto vinculado, push-dispatch está activa. Las tareas de cron son xodo-internal-reminders, xodo-reminder-retention, xodo-push y xodo-push-retention. Se verificó que la huella SHA-256 de la pública de GitHub coincide con la de Supabase. La compilación con acceso privado y push pasó. La respuesta con cola vacía no acredita entrega a un proveedor. El flujo manual de Pages conserva push_beta apagado por defecto.

Para instalaciones nuevas, sin regenerar la pareja de la instalación activa, seguir estos pasos.

1. Generar una sola pareja VAPID P-256 con una herramienta de confianza en un entorno privado. Conservar la pareja en el gestor de secretos del propietario. Evitar imprimir la privada en registros o pasarla como argumento de consola.
2. En Supabase, Edge Functions → Secrets, registrar VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY en base64url sin relleno, junto con VAPID_SUBJECT como URL HTTPS de contacto del proyecto. No activar ECE_KEYLOG.
3. En GitHub, Settings → Secrets and variables → Actions → Variables, registrar únicamente VITE_VAPID_PUBLIC_KEY con la misma pública. El flujo valida la clave y requiere private_beta si se selecciona push_beta.
4. Antes del lanzamiento, probar una compilación aislada con VITE_ENABLE_PUSH_BETA=true, la pública y una cuenta de prueba autorizada. Suscribir el dispositivo por decisión de su titular. Probar el envío de un aviso genérico con el dispositivo bloqueado y revisar reintentos, baja y expiración.
5. Tras validar el envío, programar en un entorno de servidor protegido la invocación POST de /functions/v1/push-dispatch con la clave secreta de servicio en la cabecera apikey cargada desde un almacén seguro. Nunca guardar esa cabecera en cron.job, Git, el cliente ni las trazas. Verificar la cola antes de activar el envío periódico.

### Programador activo

En un proyecto nuevo, aplicar las migraciones, desplegar push-dispatch y ejecutar supabase/operations/push/hosted.sql como postgres. Probar con la cola vacía mediante `select xodo_ops.dispatch_due('REFERENCIA',true)`. Verificar que net._http_response para ese identificador devuelve 200 sin reservas ni fallos. Tras comprobar la recepción real, sustituir PROJECT_REF en supabase/operations/push/schedule.sql por la referencia del proyecto y ejecutar una sola vez. La instalación actual ya está programada.

Cada minuto xodo-push revisa trabajos pendientes y reservas vencidas. Solo llama al emisor cuando hay trabajo. La autorización expira en 45 segundos y se consume de manera atómica. Para detener nuevos envíos automáticos, ejecutar `select cron.unschedule('xodo-push')`. La tarea de retención elimina los registros de ejecución de más de 14 días. No activar simultáneamente el temporizador externo.

### Alternativa de servidor sin instalar

La carpeta supabase/operations/push contiene una opción de ejecución con Node 24 y systemd. Es independiente de Pages. La revisión local comprobó las peticiones simuladas y las respuestas de error. No se ha instalado en un servidor ni probado bajo systemd.

1. En un servidor Linux de confianza con systemd y soporte para LoadCredential, instalar los dos archivos .mjs en /opt/xodo y las unidades xodo-push.service y xodo-push.timer en /etc/systemd/system. Los archivos y sus carpetas deben pertenecer a root y solo root podrá modificarlos. Comprobar que Node se encuentra en /usr/bin/node.
2. Guardar únicamente XODO_PROJECT_REF con la referencia del proyecto de veinte caracteres en /etc/xodo/project.conf. En /etc/xodo/dispatcher, aprovisionar mediante el gestor de secretos una clave secreta de backend del mismo proyecto, como texto sin comillas. Usar permisos 0600 y dueño root para ambos archivos. La clave tiene permisos elevados. Nunca copiarla al repositorio, a la terminal, a Pages ni a la configuración del navegador.
3. Ejecutar systemd-analyze verify sobre ambas unidades y systemctl daemon-reload. Con la cola aislada y solo un aviso de prueba autorizado, ejecutar systemctl start xodo-push.service una vez. Verificar la recepción y la baja desde el dispositivo. El recuento de trabajos reservados en el registro del servicio no acredita la entrega.
4. Tras validar el envío y eliminar los datos de prueba, activar una sola instancia mediante systemctl enable --now xodo-push.timer. Revisar systemctl list-timers xodo-push.timer y el panel administrativo. Para detener futuras ejecuciones usar systemctl disable --now xodo-push.timer. Si hay errores, revisar la función y la cola sin imprimir secretos ni repetir manualmente envíos aceptados.

La tarea reserva como máximo cinco avisos por minuto. Las reprogramaciones de los intentos son responsabilidad de la cola SQL. El proceso rechaza redirecciones, termina a los 25 segundos de espera HTTP y nunca registra la respuesta del proveedor.

## Prueba visual en una red local de confianza

En el PC, desde la carpeta del proyecto, usa `node scripts/device-preview.mjs` para la prueba en el propio equipo. Para habilitar el acceso desde el teléfono en la misma red privada, agrega como único argumento la dirección IPv4 privada del PC que muestra `ipconfig`. El proceso muestra la URL con puerto 4189. Cualquier equipo con acceso a esa dirección podrá ver la muestra pública mientras esté activa. Detén la prueba con Ctrl+C. No abras puertos del router.

El proceso compila en una carpeta temporal, desactiva la beta privada, el registro del service worker y las notificaciones. Usa HTTP para la revisión visual. No introduzcas credenciales. La instalación y los avisos requieren una prueba separada en un origen HTTPS autorizado.

1. En Safari del iPhone y en Chrome de la tablet, abre la URL, entra en la vista previa y pulsa Medir introducción. Deja la pantalla activa y quieta.
2. Anota el modelo, sistema, navegador, orientación, dimensiones, mediana y P95 de tres pasadas. P95 es el intervalo que no superan el 95 % de las muestras. Las cifras describen llamadas del navegador y no garantizan la frecuencia de presentación física.
3. Desliza manualmente en ambas direcciones. Comprueba las fotos, el brillo y el giro de los cupones. Repite en horizontal y con movimiento reducido. El medidor respeta esta preferencia.

## Comprobación de la versión publicada

El flujo manual registra las huellas SHA-256 de los archivos de dist antes de subir el artefacto. Tras el despliegue solicita la portada y cada recurso de la URL HTTPS devuelta por Pages, con hasta seis intentos por la propagación. Si la comparación falla, la versión puede estar publicada parcialmente o seguir mostrando contenido anterior. El fallo no revierte el despliegue. Revisa la lista de rutas indicadas antes de compartir el enlace.

Para ensayar sin publicar, compila con VITE_BASE_PATH=/xodo/ y ejecuta `node scripts/verify-pages.mjs local` con la misma variable. El ensayo comprueba los archivos y después exige que una huella incorrecta de la portada genere un error. La línea de aviso sobre index.html es intencionada en esta segunda parte.
