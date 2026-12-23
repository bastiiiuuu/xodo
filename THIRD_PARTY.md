# Recursos de terceros

Se consultaron las páginas de los repositorios de [Taste](https://github.com/leonxlnx/taste-skill), [Impeccable](https://github.com/pbakaus/impeccable), [Emil Kowalski](https://github.com/emilkowalski/skills), [Scroll Craft](https://github.com/nateherkai/scroll-craft), [Playwright](https://github.com/microsoft/playwright) y [Supabase Agent Skills](https://github.com/supabase/agent-skills). No se han instalado ni ejecutado sus skills. Queda pendiente revisar contenido, versiones y licencias antes de incorporar código de esos repositorios.

Las dependencias npm y sus versiones exactas se registran en package-lock.json. Las fuentes DM Sans y Playfair Display se cargan desde Google Fonts; queda pendiente incorporarlas localmente y registrar las licencias correspondientes.

Los iconos `public/icons` son dibujos originales del proyecto; los PNG se generan desde el SVG con `scripts/generate-icons.mjs`. Los workflows fijan acciones oficiales de GitHub por SHA; su ejecución real y revisión periódica siguen pendientes. Referencia de despliegue: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

La función experimental `push-dispatch` referencia `@supabase/server` 1.10.0 (MIT) y `web-push` 3.6.7 (MPL-2.0); las dependencias transitivas e integridades están fijadas en `supabase/functions/push-dispatch/deno.lock`. Se comprobó localmente con Deno 2.9.10, sin envío de red. La compatibilidad con el runtime Edge alojado sigue pendiente.
