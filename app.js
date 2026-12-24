const qr = document.querySelector('#registro-qr img');
const qrPlaceholder = document.querySelector('#registro-qr p');

function showQr() {
  qr.hidden = false;
  qrPlaceholder.hidden = true;
}

if (qr.naturalWidth > 0) showQr();
else qr.addEventListener('load', showQr, { once: true });

const storageKey = 'itinerario-eduardo-nrf-2027:notes';
const form = document.querySelector('#notes-form');
const fields = document.querySelector('#entry-fields');
const textInput = document.querySelector('#entry-text');
const typeInput = document.querySelector('#entry-type');
const list = document.querySelector('#notes-list');
const status = document.querySelector('#storage-status');
const message = document.querySelector('#notes-message');
const retryButton = document.querySelector('#notes-retry');
let store;
let entries = [];
let busy = false;

function localStore() {
  const read = () => JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  const write = (rows) => localStorage.setItem(storageKey, JSON.stringify(rows));
  return {
    description: 'Guardado en este navegador.',
    list: read,
    add: (entry) => {
      const row = {
        ...entry,
        id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join(''),
        hecho: false,
        created_at: new Date().toISOString()
      };
      write([row, ...read()]);
    },
    update: (id, hecho) => write(read().map((row) => row.id === id ? { ...row, hecho } : row)),
    remove: (id) => write(read().filter((row) => row.id !== id))
  };
}

function remoteStore({ supabaseUrl, supabaseAnonKey }) {
  const endpoint = new URL('/rest/v1/notes', supabaseUrl);
  const headers = { apikey: supabaseAnonKey };
  if (!supabaseAnonKey.startsWith('sb_publishable_')) {
    headers.Authorization = 'Bearer ' + supabaseAnonKey;
  }

  async function request(method, query, data) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams(query).toString();
    const options = { method, headers: { ...headers }, cache: 'no-store' };
    if (method !== 'GET') options.headers.Prefer = 'return=minimal';
    if (data) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
    const response = await fetch(url, options);
    if (!response.ok) throw new Error('Error al consultar Supabase');
    if (method === 'GET') return response.json();
  }

  return {
    description: 'Guardado en línea.',
    async list() {
      const rows = [];
      const pageSize = 500;
      for (let offset = 0; ; offset += pageSize) {
        const page = await request('GET', {
          select: 'id,tipo,texto,hecho,created_at',
          order: 'created_at.desc,id.desc',
          limit: pageSize,
          offset
        });
        rows.push(...page);
        if (page.length < pageSize) return rows;
      }
    },
    add: (entry) => request('POST', {}, entry),
    update: (id, hecho) => request('PATCH', { id: 'eq.' + id }, { hecho }),
    remove: (id) => request('DELETE', { id: 'eq.' + id })
  };
}

async function chooseStore() {
  if (location.protocol === 'file:') return localStore();
  const response = await fetch('/api/config', { cache: 'no-store' });
  if (response.status === 404) return localStore();
  if (!response.ok) throw new Error('Error al cargar la configuración');
  const config = await response.json();
  return config.configured ? remoteStore(config) : localStore();
}

function renderEntries() {
  list.replaceChildren();
  if (entries.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'muted small';
    empty.textContent = 'Aún no hay notas ni pendientes.';
    list.append(empty);
    return;
  }

  for (const entry of entries) {
    const item = document.createElement('li');
    item.className = entry.hecho ? 'note is-done' : 'note';
    const header = document.createElement('div');
    header.className = 'note-header';
    const label = document.createElement('span');
    const type = entry.tipo === 'pendiente' ? 'Pendiente' : 'Nota';
    label.textContent = entry.hecho ? type + ' · Hecho' : type;
    header.append(label);
    const body = document.createElement('p');
    body.className = 'note-text';
    body.textContent = entry.texto;
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(
      entryButton(entry.hecho ? 'Desmarcar' : 'Marcar como hecho', () => change(() => store.update(entry.id, !entry.hecho), 'Estado actualizado.')),
      entryButton('Borrar', () => {
        if (window.confirm('¿Quieres borrar esta entrada?')) {
          change(() => store.remove(entry.id), 'Entrada borrada.');
        }
      })
    );
    item.append(header, body, actions);
    list.append(item);
  }
}

function entryButton(label, action) {
  const button = document.createElement('button');
  button.className = 'button secondary';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

function disableActions(disabled) {
  fields.disabled = disabled;
  for (const button of list.querySelectorAll('button')) button.disabled = disabled;
}

async function loadEntries() {
  if (busy) return;
  busy = true;
  disableActions(true);
  retryButton.hidden = true;
  message.textContent = '';
  status.textContent = 'Abriendo tus notas…';
  try {
    store = await chooseStore();
    entries = await store.list();
    renderEntries();
    status.textContent = store.description;
    disableActions(false);
  } catch {
    status.textContent = 'No se pudieron cargar las notas.';
    retryButton.hidden = false;
  } finally {
    busy = false;
  }
}

async function change(write, success, afterWrite) {
  if (busy) return;
  busy = true;
  disableActions(true);
  message.textContent = 'Guardando…';
  try {
    await write();
    if (afterWrite) afterWrite();
    entries = await store.list();
    renderEntries();
    message.textContent = success;
    disableActions(false);
    if (afterWrite) textInput.focus();
  } catch {
    message.textContent = 'No se pudo confirmar el cambio. Vuelve a cargar la lista para comprobarlo.';
    retryButton.hidden = false;
  } finally {
    busy = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const texto = textInput.value.trim();
  if (!texto) {
    message.textContent = 'Escribe una nota o un pendiente.';
    textInput.focus();
    return;
  }
  change(() => store.add({ tipo: typeInput.value, texto }), 'Entrada agregada.', () => form.reset());
});

retryButton.addEventListener('click', loadEntries);

window.addEventListener('storage', (event) => {
  if (event.key === storageKey && store?.description === 'Guardado en este navegador.') loadEntries();
});

loadEntries();
