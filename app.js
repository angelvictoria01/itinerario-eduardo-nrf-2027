const statusEl = document.querySelector('#notes-status');
const list = document.querySelector('#notes-list');
const empty = document.querySelector('#notes-empty');
const form = document.querySelector('#note-form');
const input = document.querySelector('#note-text');
const types = [...document.querySelectorAll('.toggle button')];
const key = 'itinerario-eduardo-notas';
let config;
let type = 'pendiente';
let busy = false;

for (const button of document.querySelectorAll('.copy')) {
  button.addEventListener('click', async () => {
    const label = button.dataset.copy + ' ⧉';
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = button.dataset.copy + ' ✓';
    } catch {
      button.textContent = 'Copia manual';
    }
    setTimeout(() => { button.textContent = label; }, 1400);
  });
}

for (const button of types) {
  button.addEventListener('click', () => {
    type = button.dataset.tipo;
    for (const option of types) {
      const active = option === button;
      option.classList.toggle('active', active);
      option.setAttribute('aria-pressed', String(active));
    }
  });
}

const loadLocal = () => JSON.parse(localStorage.getItem(key) ?? '[]');
const saveLocal = (rows) => localStorage.setItem(key, JSON.stringify(rows));

async function request(method, id, data) {
  const endpoint = new URL('/rest/v1/notes', config.supabaseUrl);
  if (id) endpoint.searchParams.set('id', 'eq.' + id);
  if (method === 'GET') endpoint.searchParams.set('order', 'created_at.desc');
  const headers = { apikey: config.supabaseAnonKey };
  if (!config.supabaseAnonKey.startsWith('sb_publishable_')) {
    headers.Authorization = 'Bearer ' + config.supabaseAnonKey;
  }
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch(endpoint, { method, headers, body: data ? JSON.stringify(data) : undefined, cache: 'no-store' });
  if (!response.ok) throw new Error('Error al consultar Supabase');
  if (method === 'GET') return response.json();
}

function makeButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

async function refresh() {
  const entries = config ? await request('GET') : loadLocal();
  empty.hidden = entries.length > 0;
  list.replaceChildren();
  for (const row of entries) {
    const item = document.createElement('li');
    item.classList.toggle('hecho', row.hecho);
    const tag = document.createElement('span');
    tag.className = row.tipo === 'pendiente' ? 'tag pendiente' : 'tag';
    tag.textContent = row.tipo;
    const text = document.createElement('span');
    text.className = 'texto';
    text.textContent = row.texto;
    item.append(tag, text);
    if (row.hecho) {
      const done = document.createElement('span');
      done.className = 'done-label';
      done.textContent = 'Hecho';
      item.append(done);
    }
    item.append(
      makeButton(row.hecho ? 'Reabrir' : 'Hecho', () => change(() => config
        ? request('PATCH', row.id, { hecho: !row.hecho })
        : saveLocal(loadLocal().map((entry) => entry.id === row.id ? { ...entry, hecho: !entry.hecho } : entry)))),
      makeButton('Borrar', () => change(() => config
        ? request('DELETE', row.id)
        : saveLocal(loadLocal().filter((entry) => entry.id !== row.id))))
    );
    list.append(item);
  }
}

const storageMessage = () => config ? 'Tus notas y pendientes se guardan en línea.' : 'Tus notas y pendientes se guardan en este dispositivo.';

async function change(write, complete) {
  if (busy) return;
  busy = true;
  try {
    await write();
    if (complete) complete();
    await refresh();
    statusEl.textContent = storageMessage();
  } catch {
    statusEl.textContent = 'No se pudo confirmar el cambio. Revisa la conexión y vuelve a cargar la página.';
  } finally {
    busy = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const texto = input.value.trim();
  if (!texto) return;
  change(() => config ? request('POST', null, { texto, tipo: type }) : saveLocal([
    { id: 'local-' + crypto.randomUUID(), texto, tipo: type, hecho: false, created_at: new Date().toISOString() },
    ...loadLocal()
  ]), () => { input.value = ''; });
});

async function start() {
  busy = true;
  try {
    const response = await fetch('/api/config', { cache: 'no-store' });
    const body = response.ok ? await response.json() : null;
    if (body?.supabaseUrl && body?.supabaseAnonKey) config = body;
  } catch {
    // The standalone page uses the existing browser storage.
  }
  try {
    statusEl.textContent = storageMessage();
    statusEl.classList.toggle('online', Boolean(config));
    await refresh();
  } catch {
    statusEl.textContent = 'No se pudieron cargar las notas.';
  } finally {
    busy = false;
  }
}

start();
