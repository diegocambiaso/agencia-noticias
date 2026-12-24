# AGENTS.md

## Estado y remoto
- Portal estático inicial sin dependencias ni build: HTML/CSS/JS + script Python de librería estándar. No añadir frameworks ni gestores de paquetes sin acordarlo.
- Remoto: `diegocambiaso/agencia-noticias` (privado), rama `main`. La carpeta local `news` y el repo no comparten nombre.
- GitHub Pages gratis exige repo **público**; con el repo privado hay que usar otro hosting estático gratuito o hacerlo público.

## Arquitectura
- `index.html`, `styles.css`, `app.js`: panel editorial (candidatas → editor 5W → en curación → publicadas → directrices), sin framework.
- `data/sources.json`: fuentes RSS en español (`enabled` activa/desactiva cada una). Fuentes iniciales verificadas: BBC Mundo, El País, 20minutos, Europa Press, Clarín.
- `data/candidates.json`: generado por `scripts/fetch_sources.py`; **no editar a mano** (lo sobrescribe el workflow cada 6 h).
- `.github/workflows/update-candidates.yml`: cron `0 */6 * * *` + `workflow_dispatch`; commitea `data/candidates.json` si cambió.
- `docs/directrices-curacion.md`: estados, criterios de selección, plantilla 5W y checklist de publicación.

## Datos y verificación
- Los cambios editoriales viven en `localStorage` (`agencia-noticias:v1`, mapa `id → {status, adaptation, updatedAt}`) y se sacan con **Exportar publicadas (.json)**; no hay base de datos ni backend.
- Servir siempre por HTTP (`python -m http.server 8000`): abrir `index.html` con `file://` bloquea `fetch('data/candidates.json')`.
- Comandos: `python -m http.server 8000` (panel) · `python scripts/fetch_sources.py` (refrescar candidatas; `--limit N --dry-run` para probar sin escribir).
- Sin build, lint ni tests: tras un cambio, comprobar en el navegador el recorrido `propuesta` → `selección` → `curaduría` → `publicada` y que el script de fuentes no reporte errores.
- Español en interfaz, documentación y mensajes; toda pieza sigue las directrices 5W (titular propio, entradilla, qué/quién/cuándo/dónde/por qué, cuerpo, fuente + enlace; dato ausente = «No especificado»).
