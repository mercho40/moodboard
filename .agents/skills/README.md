# Skills para agentes

Viven en `.agents/skills/`, y `.claude/skills` es un enlace a esta carpeta para que Claude Code también las encuentre.
Están copiadas tal cual del original, en un commit fijo.

| Skill | Original | Commit | Ruta |
|---|---|---|---|
| `workers-best-practices` | https://github.com/cloudflare/skills | `632f781` | `skills/workers-best-practices/` |
| `wrangler` | https://github.com/cloudflare/skills | `632f781` | `skills/wrangler/` |

Su licencia es `cloudflare-LICENSE` (Apache 2.0). Para actualizarlas, volver a copiar las carpetas desde un commit más
nuevo. El servidor MCP de Cloudflare (`https://mcp.cloudflare.com/mcp`) se configura por proyecto en T3 Code.
