# Registro de integración de Xodó

Revisión en rama redesign/dreamy-glass. Se obtuvieron árboles Git sin checkout fuera del proyecto y se leyeron archivos por objeto. No se instaló ningún complemento, hook o actualizador. Las referencias son estáticas. No se concedió acceso a cuentas ni se ejecutaron scripts de estos clones. Se usa el runner local de Playwright fijado en package-lock.json.

| Fuente y revisión | Documento revisado | Aplicación y comprobación |
|---|---|---|
| leonxlnx/taste-skill bada7b70eb0c0f0d59ebfeac5c3022d54646b0eb | skills/taste-skill/SKILL.md | Controles junto al contenido y recuperación del foco en HolographicCoupon. El hook gate.mjs y los generadores se excluyen porque requerirían ejecutar Node externo. |
| pbakaus/impeccable 3c761b60f7ef4c27c8254692b7138b63ff9a90df | .agents/skills/impeccable/SKILL.md y reference/layout.md | Separar exploración y operación. Anverso editorial y reverso lineal con términos y acción en orden estable. Sin CLI de contexto. |
| emilkowalski/skills 82d613b20ae1ef6e8c1951232d8f8edabf784f95 | skills/animate/SKILL.md | Transformación reversible en CSS, giro de 740 ms, inclinación de 150 ms y alternativa sin transición en foil.css. |
| nateherkai/scroll-craft 75d81f74e83692add18cd7a8a8e078b8a887a579 | plugins/nateherk-design/skills/scroll-craft/SKILL.md | Secuencia reversible en StoryIntro con GSAP y escenario fijo. Ver VISUAL_AUDIT.md. Expectación con texto, nostalgia con fotos suspendidas, pausa al desaparecer las cuerdas, sorpresa al revelar el primer cupón. Inspección visual por escena con movimiento reducido. Se excluye shoot.mjs. |
| microsoft/playwright 4222ebe7f99e30789ee65f29b14ac9f29f7ff9bd | docs/src/best-practices-js.md y packages/playwright-test/package.json | v1.66.1, sin scripts de paquete de test, depende de playwright 1.66.1. Localizadores por rol y aserciones con reintentos en preview.spec.ts y story.spec.ts. |
| supabase/agent-skills c9be0e931b7930f7d02126d04774d904c381e7d7 | skills/supabase/SKILL.md | Inspección inicial de activación RLS en migraciones y búsqueda de user_metadata. Verificar por separado permisos de tabla, acceso por fila y funciones. Las pruebas de autorización siguen pendientes. |

El inventario de archivos externos es preliminar. Cualquier ejecución adicional requiere revisar antes el código, dependencias y permisos específicos.
