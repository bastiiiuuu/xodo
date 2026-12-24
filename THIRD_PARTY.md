# Recursos de terceros

Las revisiones fijas, el alcance de la inspección y las técnicas aplicadas se detallan en [SKILLS_USAGE.md](SKILLS_USAGE.md).

Las dependencias npm y sus versiones exactas se registran en package-lock.json. Xodó sirve DM Sans y Playfair Display localmente mediante @fontsource-variable/dm-sans y @fontsource-variable/playfair-display, ambas en versión 5.3.1. Licencias SIL OFL 1.1 de [DM Sans](public/licenses/dm-sans.txt) y [Playfair Display](public/licenses/playfair-display.txt).

Los iconos `public/icons` son dibujos originales del proyecto; los PNG se generan desde el SVG con `scripts/generate-icons.mjs`. Los workflows fijan acciones oficiales de GitHub por SHA; su ejecución real y revisión periódica siguen pendientes. Referencia de despliegue: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

La función experimental `push-dispatch` referencia `@supabase/server` 1.10.0 (MIT) y `web-push` 3.6.7 (MPL-2.0); las dependencias transitivas e integridades están fijadas en `supabase/functions/push-dispatch/deno.lock`. Se comprobó localmente con Deno 2.9.10, sin envío de red. La compatibilidad con el runtime Edge alojado sigue pendiente.
