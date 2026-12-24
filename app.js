/* Panel editorial de Agencia de Noticias: sin frameworks ni dependencias. */
const STORAGE_KEY = 'agencia-noticias:v1';
const FIELDS = ['titular', 'entradilla', 'que', 'quien', 'cuando', 'donde', 'por_que', 'cuerpo', 'nota'];

let candidates = [];
let local = loadLocal();
let activeId = null;
let currentView = 'candidatas';

function loadLocal() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
  } catch {
    showError('No se pudo guardar en este navegador; exportá el JSON para no perder cambios.');
  }
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== null && value !== undefined) node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child) node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function statusOf(item) {
  return local[item.id]?.status || item.status || 'propuesta';
}

function byId(id) {
  return candidates.find((item) => item.id === id);
}

function formatDate(iso) {
  if (!iso) return 'Sin fecha';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function showError(message) {
  const box = document.getElementById('load-error');
  box.textContent = message;
  box.hidden = false;
}

function switchView(name) {
  currentView = name;
  document.querySelectorAll('.view').forEach((view) => view.classList.remove('is-active'));
  document.querySelectorAll('.tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.view === name));
  document.getElementById(`view-${name}`)?.classList.add('is-active');
}

function pill(status) {
  return el('span', { class: `pill ${status}`, text: status });
}

function headMeta(item, status) {
  return el('div', { class: 'card-head' },
    pill(status),
    el('span', { class: 'source-tag', text: `${item.source_name}${item.category ? ' · ' + item.category : ''} · ${formatDate(item.published)}` }),
  );
}

function candidateCard(item) {
  return el('article', { class: 'card' },
    headMeta(item, statusOf(item)),
    el('h3', { class: 'card-title', text: item.title }),
    item.summary ? el('p', { class: 'card-summary', text: item.summary }) : null,
    el('div', { class: 'card-actions' },
      el('a', { href: item.link, target: '_blank', rel: 'noopener noreferrer', text: 'Ver fuente original ↗' }),
      el('button', {
        type: 'button', class: 'btn', text: 'Seleccionar y adaptar',
        onclick: () => {
          saveLocalValue(item.id, 'selección', local[item.id]?.adaptation || {});
          renderAll();
          openEditor(item.id);
        },
      }),
    ),
  );
}

function curacionCard(item) {
  const state = local[item.id] || {};
  return el('article', { class: 'card' },
    headMeta(item, statusOf(item)),
    el('h3', { class: 'card-title', text: state.adaptation?.titular || item.title }),
    el('p', { class: 'card-summary', text: 'Original: ' + item.title }),
    el('div', { class: 'card-actions' },
      el('button', { type: 'button', class: 'btn', text: state.status === 'descartada' ? 'Reabrir' : 'Continuar editando',
        onclick: () => {
          saveLocalValue(item.id, 'selección', state.adaptation || {});
          renderAll();
          openEditor(item.id);
        },
      }),
      el('a', { href: item.link, target: '_blank', rel: 'noopener noreferrer', text: 'Ver fuente original ↗' }),
    ),
  );
}

function publishedCard(item) {
  const a = local[item.id]?.adaptation || {};
  return el('article', { class: 'card' },
    el('div', { class: 'card-head' },
      pill('publicada'),
      el('span', { class: 'source-tag', text: `${item.source_name} · curada el ${formatDate(local[item.id]?.updatedAt)}` }),
    ),
    el('h3', { class: 'card-title', text: a.titular || item.title }),
    a.entradilla ? el('p', {}, el('strong', { text: 'Entradilla: ' }), a.entradilla) : null,
    ...[['Qué', 'que'], ['Quién', 'quien'], ['Cuándo', 'cuando'], ['Dónde', 'donde'], ['Por qué', 'por_que']]
      .filter(([, key]) => a[key])
      .map(([label, key]) => el('p', { class: 'w5' }, el('strong', { text: label + ': ' }), a[key])),
    a.cuerpo ? el('p', { class: 'card-summary', text: a.cuerpo }) : null,
    el('div', { class: 'card-actions' },
      el('a', { href: item.link, target: '_blank', rel: 'noopener noreferrer', text: 'Fuente original ↗' }),
      el('button', { type: 'button', class: 'btn btn-ghost', text: 'Editar', onclick: () => openEditor(item.id) }),
    ),
  );
}

function saveLocalValue(id, status, adaptation) {
  local[id] = { status, adaptation, updatedAt: new Date().toISOString() };
  saveLocal();
}

function renderCandidates() {
  const query = document.getElementById('search').value.trim().toLowerCase();
  const source = document.getElementById('filter-source').value;
  const list = candidates.filter((item) => {
    if (statusOf(item) !== 'propuesta') return false;
    if (source && item.source_id !== source) return false;
    if (query && !`${item.title} ${item.summary} ${item.source_name}`.toLowerCase().includes(query)) return false;
    return true;
  });
  const container = document.getElementById('candidates-list');
  container.replaceChildren(...list.map(candidateCard));
  if (!list.length) container.append(el('p', { class: 'meta', text: 'No hay candidatas con este filtro.' }));
  document.getElementById('candidates-meta').textContent = `${list.length} de ${candidates.length} candidatas · cambios se guardan en este navegador`;
}

function renderCuracion() {
  const list = candidates.filter((item) => ['selección', 'curaduría', 'descartada'].includes(statusOf(item)));
  const container = document.getElementById('curacion-list');
  container.replaceChildren(...list.map(curacionCard));
  if (!list.length) container.append(el('p', { class: 'meta', text: 'Todavía no hay noticias en curación. Seleccioná una candidata para empezar.' }));
}

function renderPublicadas() {
  const list = candidates.filter((item) => statusOf(item) === 'publicada');
  const container = document.getElementById('publicadas-list');
  container.replaceChildren(...list.map(publishedCard));
  if (!list.length) container.append(el('p', { class: 'meta', text: 'Aún no hay piezas publicadas.' }));
  document.getElementById('export').disabled = !list.length;
}

function updateCounts() {
  document.getElementById('count-candidatas').textContent = candidates.filter((i) => statusOf(i) === 'propuesta').length;
  document.getElementById('count-curacion').textContent = candidates.filter((i) => ['selección', 'curaduría', 'descartada'].includes(statusOf(i))).length;
  document.getElementById('count-publicadas').textContent = candidates.filter((i) => statusOf(i) === 'publicada').length;
}

function renderAll() {
  updateCounts();
  renderCandidates();
  renderCuracion();
  renderPublicadas();
}

function openEditor(id) {
  const item = byId(id);
  if (!item) return;
  activeId = id;
  const state = local[id] || {};
  document.getElementById('ref-title').textContent = item.title;
  document.getElementById('ref-summary').textContent = item.summary || '';
  document.getElementById('ref-link').replaceChildren(
    el('a', { href: item.link, target: '_blank', rel: 'noopener noreferrer', text: item.link }),
  );
  document.getElementById('editor-status').replaceChildren(pill(statusOf(item)));
  const form = document.getElementById('adapt-form');
  for (const field of FIELDS) {
    form.elements[field].value = state.adaptation?.[field] || '';
  }
  document.getElementById('form-msg').hidden = true;
  switchView('editor');
  window.scrollTo(0, 0);
}

function exportPublished() {
  const published = candidates.filter((item) => statusOf(item) === 'publicada').map((item) => ({
    id: item.id,
    estado: 'publicada',
    actualizado: local[item.id].updatedAt,
    fuente: item.source_name,
    enlace_original: item.link,
    publicado_original: item.published,
    adaptacion: local[item.id].adaptation,
  }));
  const blob = new Blob([JSON.stringify(published, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: `publicadas-${new Date().toISOString().slice(0, 10)}.json` });
  link.click();
  URL.revokeObjectURL(url);
}

async function loadCandidates() {
  try {
    const response = await fetch('data/candidates.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    candidates = data.items || [];
    const select = document.getElementById('filter-source');
    const sources = data.sources || [];
    select.replaceChildren(
      el('option', { value: '', text: 'Todas' }),
      ...sources.map((s) => el('option', { value: s.id, text: s.name })),
    );
    document.getElementById('load-error').hidden = true;
    renderAll();
  } catch (error) {
    showError(`No se pudo cargar data/candidates.json (${error}). Servilo con: python -m http.server 8000`);
  }
}

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => switchView(tab.dataset.view));
});
document.getElementById('search').addEventListener('input', renderCandidates);
document.getElementById('filter-source').addEventListener('change', renderCandidates);
document.getElementById('reload').addEventListener('click', loadCandidates);
document.getElementById('editor-back').addEventListener('click', () => switchView('candidatas'));
document.getElementById('export').addEventListener('click', exportPublished);

document.getElementById('adapt-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const action = event.submitter?.dataset.action || 'borrador';
  const form = event.currentTarget;
  const adaptation = Object.fromEntries(FIELDS.map((field) => [field, form.elements[field].value.trim()]));
  const required = ['titular', 'entradilla', 'que', 'quien', 'cuando', 'donde', 'por_que', 'cuerpo'];
  if (action === 'publicar' && required.some((field) => !adaptation[field])) {
    const msg = document.getElementById('form-msg');
    msg.textContent = 'Completá titular, entradilla, los 5W y el cuerpo antes de publicar.';
    msg.hidden = false;
    return;
  }
  saveLocalValue(activeId, action === 'publicar' ? 'publicada' : 'curaduría', adaptation);
  renderAll();
  document.getElementById('editor-status').replaceChildren(pill(statusOf(byId(activeId))));
  if (action === 'publicar') {
    switchView('publicadas');
  } else {
    const msg = document.getElementById('form-msg');
    msg.textContent = 'Borrador guardado en este navegador.';
    msg.hidden = false;
  }
});

document.getElementById('editor-discard').addEventListener('click', () => {
  if (!activeId) return;
  const form = document.getElementById('adapt-form');
  const adaptation = Object.fromEntries(FIELDS.map((field) => [field, form.elements[field].value.trim()]));
  saveLocalValue(activeId, 'descartada', adaptation);
  renderAll();
  switchView('curacion');
});

loadCandidates();
