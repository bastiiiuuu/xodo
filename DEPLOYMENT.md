# Despliegue de vista previa

La aplicación todavía no está lista para datos privados. El workflow de Pages solo se ejecuta manualmente y permite habilitar expresamente la beta privada; el despliegue actual la tiene habilitada. GitHub Pages es público; no subas fotografías personales ni claves privadas al repositorio o al artefacto.

1. Crea o selecciona un repositorio de GitHub autorizado y sube el código sin archivos `.env.local` ni contenido personal.
2. En Settings → Pages, elige GitHub Actions como origen.
3. En Actions, ejecuta manualmente «Publicar vista previa en GitHub Pages». El workflow calcula la ruta base para el repositorio o el sitio de usuario/organización.
4. Comprueba el resultado en la URL que GitHub informe. La vista previa actual está en https://bastiiiuuu.github.io/xodo/; todavía no es la entrega privada definitiva.

Para ensayar un subdirectorio localmente en PowerShell: `$env:VITE_BASE_PATH='/xodo/'; npm run build; npm run preview -- --host 127.0.0.1` y abre la ruta `/xodo/` indicada por Vite. Una instalación PWA requiere HTTPS o localhost. En iPhone se utiliza Compartir → Añadir a pantalla de inicio; la instalación física y Web Push siguen sin probarse.

La página sin conexión solo informa de la falta de red; no muestra datos ni fotografías almacenados. El service worker únicamente guarda ese aviso estático. Hay código experimental para recordatorios y Web Push, pero no está activado ni probado en el proyecto real. Cualquier uso de un dominio personalizado, permisos de GitHub y configuración de Supabase requiere comprobar la configuración real antes de publicar.

## Recordatorios internos (todavía sin activar)

La migración `202612230012_internal_reminders.sql` crea la cola y el procesador, pero no programa ninguna tarea. Después de aplicar y probar las migraciones en un entorno controlado, un operador con acceso autorizado puede habilitar Supabase Cron y ejecutar `supabase/operations/schedule_reminders.sql` desde el editor SQL. El script se detiene si ya existe una tarea con ese nombre. La tarea llama al procesador una vez por minuto; solo crea avisos dentro de la aplicación, no envía Web Push.

Antes de activarlo, comprueba límites y configuración del proyecto y programa una cita de prueba. Comprueba los resultados y fallos en Supabase Cron. La documentación de Supabase indica que `cron.job_run_details` crece y no se limpia automáticamente; define una política de retención adecuada sin borrar otros trabajos. Consulta https://supabase.com/docs/guides/cron/quickstart. No se ha activado ni probado esta tarea en el proyecto real.

## Emisor push (desplegado, no configurado)

La función `push-dispatch` requiere las variables de servidor `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`; aún no están configuradas. La clave privada nunca debe aparecer en Git, variables `VITE_` ni la aplicación cliente. `supabase/config.toml` desactiva la verificación JWT de plataforma porque el propio wrapper exige una clave secreta de servicio en `apikey`. Una prueba GET confirmó el rechazo de acceso anónimo y con clave pública, y la aceptación de la clave secreta sin enviar mensajes. No se ha creado ni programado la invocación externa.

Antes de considerar su activación, probar la autenticación de servicio, los límites de red saliente, la expiración de suscripciones y los reintentos con un proyecto y dispositivos de prueba. El aviso push no contiene texto privado. `ECE_KEYLOG` no debe habilitarse. La biblioteca aplica un timeout de inactividad de socket, no un límite total, y la entrega puede duplicarse tras una caída entre aceptación y confirmación.

