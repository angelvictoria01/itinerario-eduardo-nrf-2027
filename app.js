// Itinerario Eduardo Morales Franco · NRF 2027
// Notas/pendientes en Supabase (REST) si /api/config entrega SUPABASE_URL y
// SUPABASE_ANON_KEY desde las variables de entorno de Vercel.
// Sin esa configuración, guarda en localStorage de este dispositivo.
(function () {
  var A = window.ASSETS || {};
  function setImg(id, src) { var el = document.getElementById(id); if (el && src) el.src = src; }
  setImg('logo-vsafe', A.vsafeYellow);
  setImg('logo-venteks', A.venteksDark);
  setImg('logo-vsafe-footer', A.vsafeDark);
  setImg('logo-venteks-footer', A.venteksWhite);
  setImg('hero-img', A.hero);
  setImg('hotel-img', A.hotel);
  setImg('qr-img', A.qr);

  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy');
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      var old = b.textContent; b.textContent = t + ' ✓';
      setTimeout(function () { b.textContent = old; }, 1400);
    });
  });

  var statusEl = document.getElementById('notes-status');
  var listEl = document.getElementById('notes-list');
  var emptyEl = document.getElementById('notes-empty');
  var form = document.getElementById('note-form');
  var input = document.getElementById('note-text');
  var tipo = 'pendiente';
  document.querySelectorAll('.toggle button').forEach(function (b) {
    b.addEventListener('click', function () {
      tipo = b.getAttribute('data-tipo');
      document.querySelectorAll('.toggle button').forEach(function (x) { x.classList.toggle('active', x === b); });
    });
  });

  var cfg = null; // {supabaseUrl, supabaseAnonKey}
  var LS_KEY = 'itinerario-eduardo-notas';

  function localLoad() { try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e) { return []; } }
  function localSave(notes) { localStorage.setItem(LS_KEY, JSON.stringify(notes)); }

  function headers(extra) {
    var h = { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function api(path, opts) {
    return fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + path, opts).then(function (r) {
      if (!r.ok) throw new Error('Supabase ' + r.status);
      return r.status === 204 ? null : r.json();
    });
  }

  var store = {
    online: false,
    list: function () {
      if (this.online) return api('notes?select=*&order=created_at.desc', { headers: headers() });
      return Promise.resolve(localLoad());
    },
    add: function (texto, tipo) {
      if (this.online) return api('notes', { method: 'POST', headers: headers({ Prefer: 'return=representation' }), body: JSON.stringify({ texto: texto, tipo: tipo }) }).then(function (r) { return r[0]; });
      var notes = localLoad();
      var n = { id: 'local-' + Date.now(), texto: texto, tipo: tipo, hecho: false, created_at: new Date().toISOString() };
      notes.unshift(n); localSave(notes); return Promise.resolve(n);
    },
    toggle: function (note) {
      if (this.online) return api('notes?id=eq.' + encodeURIComponent(note.id), { method: 'PATCH', headers: headers({ Prefer: 'return=representation' }), body: JSON.stringify({ hecho: !note.hecho }) });
      var notes = localLoad().map(function (n) { if (n.id === note.id) n.hecho = !n.hecho; return n; });
      localSave(notes); return Promise.resolve();
    },
    remove: function (note) {
      if (this.online) return api('notes?id=eq.' + encodeURIComponent(note.id), { method: 'DELETE', headers: headers() });
      localSave(localLoad().filter(function (n) { return n.id !== note.id; })); return Promise.resolve();
    }
  };

  function render(notes) {
    listEl.innerHTML = '';
    emptyEl.hidden = notes.length > 0;
    notes.forEach(function (n) {
      var li = document.createElement('li');
      if (n.hecho) li.className = 'hecho';
      var tag = document.createElement('span');
      tag.className = 'tag ' + n.tipo; tag.textContent = n.tipo;
      var txt = document.createElement('span');
      txt.className = 'texto'; txt.textContent = n.texto;
      li.appendChild(tag); li.appendChild(txt);
      if (n.hecho) { var d = document.createElement('span'); d.className = 'done-label'; d.textContent = 'Hecho'; li.appendChild(d); }
      var tBtn = document.createElement('button');
      tBtn.textContent = n.hecho ? 'Reabrir' : 'Hecho';
      tBtn.addEventListener('click', function () { store.toggle(n).then(refresh); });
      var del = document.createElement('button');
      del.textContent = 'Borrar';
      del.addEventListener('click', function () { store.remove(n).then(refresh); });
      li.appendChild(tBtn); li.appendChild(del);
      listEl.appendChild(li);
    });
  }
  function refresh() { return store.list().then(render).catch(function () { statusEl.textContent = 'No se pudieron cargar las notas. Revisa tu conexión.'; }); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var texto = input.value.trim();
    if (!texto) return;
    input.value = '';
    store.add(texto, tipo).then(refresh);
  });

  fetch('/api/config').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (c) {
    if (c && c.supabaseUrl && c.supabaseAnonKey) {
      cfg = c; store.online = true;
      statusEl.textContent = 'Tus notas y pendientes se guardan en línea.';
      statusEl.className = 'status online';
    } else {
      statusEl.textContent = 'Tus notas y pendientes se guardan en este dispositivo.';
    }
    refresh();
  });
})();
