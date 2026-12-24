# Agencia de Noticias

Portal editorial para **buscar, proponer, seleccionar, curar y publicar** noticias. Sin frameworks ni dependencias: HTML, CSS y JavaScript estáticos, más un script Python (solo librería estándar) para refrescar las candidatas desde fuentes RSS definidas.

## Flujo

`propuesta` → `selección` → `curaduría` → `publicada` (o `descartada`). Las directrices y la plantilla 5W están en [`docs/directrices-curacion.md`](docs/directrices-curacion.md).

## Uso local

```bash
python -m http.server 8000
```

Abrir `http://localhost:8000`. Conviene servirlo por HTTP (abrir `index.html` con `file://` bloquea la carga del JSON).

El panel carga `data/candidates.json`; los cambios editoriales (selección, borradores y publicadas) se guardan en `localStorage` del navegador y se pueden exportar a JSON con **Exportar publicadas**.

## Actualizar las candidatas

Editar `data/sources.json` (fuentes RSS en español) y ejecutar:

```bash
python scripts/fetch_sources.py            # escribe data/candidates.json (8 noticias por fuente)
python scripts/fetch_sources.py --limit 15 --dry-run
```

`.github/workflows/update-candidates.yml` ejecuta el script cada 6 horas y al lanzarlo a mano, y commitea `data/candidates.json` si cambió.

## Servidor gratuito

Estático, apto para GitHub Pages: en **Settings → Pages**, activar `main` / raíz.

> Nota: GitHub Pages gratis requiere repositorio **público**. Si `agencia-noticias` sigue privado, usar otro hosting estático gratuito (p. ej. Cloudflare Pages o Netlify) o hacer público el repositorio.
