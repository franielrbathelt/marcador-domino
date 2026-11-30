/* Interfaz del marcador de dominó. Todo funciona sin conexión; los datos viven en localStorage. */
(function () {
  'use strict';

  var KEY = 'domino-score-v1';
  var TARGETS = [100, 150, 200, 250, 300];
  var QUICK = [5, 10, 15, 20, 25, 30, 40, 50];

  /* ---------- Iconos (trazo simple y consistente) ---------- */
  function ic(path, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '>' + path + '</svg>';
  }
  var I = {
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    undo: ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    back: ic('<path d="m15 18-6-6 6-6"/>'),
    close: ic('<path d="M18 6 6 18M6 6l12 12"/>'),
    board: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 3v18"/><circle cx="7.5" cy="12" r=".8" fill="currentColor"/><circle cx="16.5" cy="12" r=".8" fill="currentColor"/>'),
    history: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'),
    trophy: ic('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
    crown: ic('<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
    backspace: ic('<path d="M21 5H9l-6 7 6 7h12z"/><path d="m16 9-4 6M12 9l4 6"/>'),
    trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    share: ic('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>'),
    newg: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>')
  };
  var LOGO = '<svg viewBox="0 0 48 48" width="34" height="34"><rect x="5" y="3" width="38" height="42" rx="9" fill="#fff"/><path d="M10 24h28" stroke="#153f31" stroke-width="2.5" stroke-linecap="round"/><g fill="#153f31"><circle cx="17" cy="11" r="2.6"/><circle cx="31" cy="17" r="2.6"/><circle cx="24" cy="14" r="2.6"/><circle cx="17" cy="33" r="2.6"/><circle cx="31" cy="33" r="2.6"/><circle cx="17" cy="40" r="2.6" opacity="0"/><circle cx="24" cy="36.5" r="2.6"/></g></svg>';

  /* ---------- Estado y persistencia ---------- */
  var state = load();
  var ui = { view: 'game', sheet: null, entry: null, setup: null, win: false, detail: null, confirm: null };

  function defaultState() {
    var names = ['Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'];
    var players = names.map(function (n, i) { return { id: DL.uid() + i, name: n, color: DL.COLORS[i] }; });
    var s = { players: players, settings: { sound: true, vibrate: true, type: 'pairs', target: 200 }, game: null, history: [] };
    s.game = DL.newGame('pairs', 200, [{ ids: [players[0].id, players[1].id], name: '' }, { ids: [players[2].id, players[3].id], name: '' }]);
    return s;
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.players && s.settings && s.history) return s;
      }
    } catch (e) { /* almacenamiento no disponible */ }
    return defaultState();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignorar */ }
  }

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function tname(i) { return DL.teamLabel(state.game.teams[i], state.players); }
  function fmtDate(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('es', { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  }
  function toast(msg) {
    var host = $('#toast-host');
    host.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { host.innerHTML = ''; }, 2200);
  }
  var actx = null;
  function tone(freqs) {
    if (!state.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.12;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.18);
      });
    } catch (e) { /* sin audio */ }
  }
  function buzz(ms) {
    if (state.settings.vibrate && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignorar */ } }
  }
  function shareText(text) {
    if (window.Android && window.Android.share) { window.Android.share(text); return; }
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(text); toast('Resultado copiado'); } catch (e) { toast('No se pudo compartir'); }
  }
  function resultText(h) {
    return 'Dominó · Meta ' + h.target + '\n' + h.teams.map(function (t, i) {
      return (i === h.winner ? '🏆 ' : '') + t.name + ': ' + h.scores[i];
    }).join('\n');
  }

  /* ---------- Render principal ---------- */
  var root = $('#app');
  var overlay = $('#overlay');

  function render() {
    var v = ui.view;
    var titles = { game: 'Marcador', history: 'Historial', board: 'Posiciones', settings: 'Ajustes', about: 'Acerca de' };
    var sub = v === 'game' ? 'Meta ' + state.game.target + ' · ' + (state.game.type === 'pairs' ? 'Parejas' : 'Individual') : '';
    var left = (v === 'settings' || v === 'about')
      ? '<button class="icon-btn" data-act="back" aria-label="Volver">' + I.back + '</button>'
      : LOGO;
    var right = v === 'game'
      ? '<button class="pill" data-act="newgame">' + I.newg + 'Nueva</button><button class="icon-btn" data-act="settings" aria-label="Ajustes">' + I.gear + '</button>'
      : (v === 'settings' ? '' : (v === 'about' ? '' : '<button class="icon-btn" data-act="settings" aria-label="Ajustes">' + I.gear + '</button>'));
    var body = v === 'game' ? gameView() : v === 'history' ? historyView() : v === 'board' ? boardView() : v === 'settings' ? settingsView() : aboutView();
    var showNav = v === 'game' || v === 'history' || v === 'board';
    root.innerHTML =
      '<header class="topbar">' + left + '<div class="brand"><div><h1>' + titles[v] + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div></div>' + right + '</header>' +
      '<main class="' + (v === 'game' ? 'game' : '') + '">' + body + '</main>' +
      (showNav ? nav() : '');
    renderOverlay();
  }

  function nav() {
    function b(view, icon, label) { return '<button data-act="nav" data-v="' + view + '" class="' + (ui.view === view ? 'on' : '') + '">' + icon + label + '</button>'; }
    return '<nav>' + b('game', I.board, 'Marcador') + b('history', I.history, 'Historial') + b('board', I.trophy, 'Posiciones') + '</nav>';
  }

  /* ---------- Marcador ---------- */
  function half(i, g, t, over) {
    var left = Math.max(0, g.target - t[i]);
    var pct = Math.min(100, Math.round(t[i] / g.target * 100));
    var lead = t[i] > t[1 - i];
    var chip = g.status === 'done' ? (g.winner === i ? '<span class="chip-lead">' + I.crown + 'Ganador</span>' : '')
      : (lead ? '<span class="chip-lead">' + I.crown + 'Va ganando</span>' : '');
    return '<div class="half t' + i + '">' +
      '<div class="name">' + esc(tname(i)) + '</div>' +
      '<div class="badge">' + chip + '</div>' +
      '<div class="score">' + t[i] + '</div>' +
      '<div class="left">' + (g.status === 'done' && g.winner === i ? '¡Meta alcanzada!' : 'Faltan ' + left) + '</div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<button class="add-btn" data-act="add" data-t="' + i + '"' + (over ? ' disabled' : '') + '>' + I.plus + 'Anotar</button>' +
      '</div>';
  }

  function gameView() {
    var g = state.game, t = DL.totals(g.rounds), run = DL.running(g.rounds), done = g.status === 'done';
    var rows = '';
    for (var k = g.rounds.length - 1; k >= 0; k--) {
      var r = g.rounds[k];
      function cell(i) {
        return r.t === i
          ? '<div class="cell c' + i + '"><b>+' + r.p + '</b><small>' + run[k][i] + '</small></div>'
          : '<div class="cell none">–</div>';
      }
      rows += '<button class="round" data-act="edit" data-i="' + k + '"><span class="n">' + (k + 1) + '</span>' + cell(0) + cell(1) + '</button>';
    }
    if (!rows) rows = '<div class="empty"><div class="dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><br>Aún no hay rondas.<br>Toca <b>Anotar</b> en el equipo que ganó la mano.</div>';
    return '<div class="tile">' + half(0, g, t, done) + half(1, g, t, done) + '</div>' +
      '<div class="rwrap">' +
      '<div class="rounds-head"><h2>Rondas · ' + g.rounds.length + '</h2><button class="undo" data-act="undo"' + (g.rounds.length ? '' : ' disabled') + '>' + I.undo + 'Deshacer</button></div>' +
      '<div class="rounds">' + rows + '</div>' +
      (done ? '<div class="banner"><span>Ganó ' + esc(tname(g.winner)) + '</span><button data-act="rematch">Revancha</button></div>' : '') +
      '</div>';
  }

  /* ---------- Historial ---------- */
  function historyView() {
    if (!state.history.length) {
      return '<div class="empty"><div class="dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><br>Las partidas terminadas aparecerán aquí.</div>';
    }
    return state.history.map(function (h, idx) {
      return '<button class="hcard" data-act="detail" data-i="' + idx + '">' +
        '<div class="meta"><span>' + fmtDate(h.finishedAt || h.startedAt) + '</span><span>Meta ' + h.target + ' · ' + h.rounds.length + ' rondas</span></div>' +
        h.teams.map(function (tm, i) {
          return '<div class="hline ' + (i === h.winner ? 'win' : 'lose') + '"><span class="tn">' + esc(tm.name) + '</span><span class="sc">' + h.scores[i] + '</span></div>';
        }).join('') + '</button>';
    }).join('');
  }

  /* ---------- Posiciones ---------- */
  function boardView() {
    var lb = DL.leaderboard(state.history, state.players);
    if (!lb.length) return '<div class="empty">Agrega jugadores en Ajustes.</div>';
    return '<div class="th"><span>Jugador</span><span>G</span><span>P</span></div><div class="list">' +
      lb.map(function (p, i) {
        var total = p.wins + p.losses, pct = total ? Math.round(p.wins / total * 100) : 0;
        return '<div class="row"><span class="rank">' + (i + 1) + '</span><span class="dot" style="background:' + p.color + '"></span>' +
          '<div class="grow"><div class="title">' + esc(p.name) + '</div>' + (total ? '<div class="meter"><i style="width:' + pct + '%"></i></div>' : '<div class="hint">Sin partidas</div>') + '</div>' +
          '<span class="num w">' + p.wins + '</span><span class="num l">' + p.losses + '</span></div>';
      }).join('') + '</div>' +
      '<p class="hint" style="color:var(--muted);font-size:13px;margin:12px 4px">G = ganadas · P = perdidas. Se calculan con las partidas del historial.</p>';
  }

  /* ---------- Ajustes ---------- */
  function sw(on, act) { return '<button class="switch ' + (on ? 'on' : '') + '" data-act="' + act + '" aria-pressed="' + on + '"></button>'; }
  function settingsView() {
    var s = state.settings;
    return '<div class="sec">Jugadores</div><div class="list">' +
      state.players.map(function (p) {
        return '<div class="row"><button class="dot" style="background:' + p.color + '" data-act="color" data-id="' + p.id + '" aria-label="Cambiar color"></button>' +
          '<input class="pname" value="' + esc(p.name) + '" maxlength="20" data-name="' + p.id + '" aria-label="Nombre">' +
          '<button class="del" data-act="delplayer" data-id="' + p.id + '" aria-label="Eliminar">' + I.trash + '</button></div>';
      }).join('') +
      '<button class="row" data-act="addplayer"><span class="dot" style="background:var(--felt);display:grid;place-items:center;color:#fff"><span style="width:14px;height:14px;display:block">' + I.plus + '</span></span><span class="title">Agregar jugador</span></button></div>' +
      '<div class="sec">Juego por defecto</div><div class="list"><div class="row" style="display:block;padding:12px 14px"><div class="seg"><button data-act="deftype" data-v="pairs" class="' + (s.type === 'pairs' ? 'on' : '') + '">Parejas (2 vs 2)</button><button data-act="deftype" data-v="solo" class="' + (s.type === 'solo' ? 'on' : '') + '">Individual</button></div>' +
      '<div class="chips" style="margin:12px 0 0">' + TARGETS.map(function (n) { return '<button data-act="deftarget" data-v="' + n + '" class="' + (s.target === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="sec">Sonido</div><div class="list">' +
      '<div class="row"><div class="grow title">Efectos de sonido</div>' + sw(s.sound, 'togsound') + '</div>' +
      '<div class="row"><div class="grow title">Vibración</div>' + sw(s.vibrate, 'togvibe') + '</div></div>' +
      '<div class="sec">Datos</div><div class="list">' +
      '<button class="row" data-act="clearhist"><div class="grow"><div class="title" style="color:var(--danger)">Borrar historial</div><div class="hint">Elimina partidas guardadas y reinicia posiciones</div></div></button>' +
      '<button class="row" data-act="about"><div class="grow title">Acerca de</div></button></div>';
  }

  function aboutView() {
    return '<div class="about"><div class="logo" style="background:var(--felt);border-radius:24px;padding:16px;display:grid;place-items:center">' + LOGO.replace('width="34" height="34"', 'width="52" height="52"') + '</div>' +
      '<h2>Marcador de Dominó</h2>Anota rondas, lleva el historial y las posiciones de tus partidas. Funciona sin Internet y guarda todo en este dispositivo.<br><br>Versión 1.0</div>';
  }

  /* ---------- Hojas y diálogos ---------- */
  function renderOverlay() {
    var h = '';
    if (ui.confirm) h = confirmHTML();
    else if (ui.win && state.game.status === 'done') h = winHTML();
    else if (ui.entry) h = entryHTML();
    else if (ui.setup) h = setupHTML();
    else if (ui.detail !== null) h = detailHTML();
    overlay.innerHTML = h;
  }

  function entryHTML() {
    var e = ui.entry, v = e.value, n = v === '' ? 0 : parseInt(v, 10);
    var editing = e.index !== null;
    return '<div class="scrim" data-act="scrim"><div class="sheet">' +
      '<div class="head"><h3>' + (editing ? 'Editar ronda ' + (e.index + 1) : 'Anotar puntos') + '</h3><button class="icon-btn" style="color:var(--ink)" data-act="closesheet" aria-label="Cerrar">' + I.close + '</button></div>' +
      '<div class="seg t">' + [0, 1].map(function (i) { return '<button class="s' + i + ' ' + (e.team === i ? 'on' : '') + '" data-act="eteam" data-t="' + i + '">' + esc(tname(i)) + '</button>'; }).join('') + '</div>' +
      '<div class="display s' + e.team + (n ? '' : ' zero') + '">' + (n ? n : '0') + '</div>' +
      '<div class="chips">' + QUICK.map(function (q) { return '<button data-act="chip" data-v="' + q + '">+' + q + '</button>'; }).join('') + '</div>' +
      '<div class="keys">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button data-act="key" data-v="' + d + '">' + d + '</button>'; }).join('') +
      '<button data-act="clear" aria-label="Borrar todo" style="font-size:16px;color:var(--muted)">Limpiar</button><button data-act="key" data-v="0">0</button><button data-act="bksp" aria-label="Borrar">' + I.backspace + '</button></div>' +
      '<div class="btns">' + (editing ? '<button class="btn danger" data-act="delround" style="flex:0 0 auto" aria-label="Eliminar ronda">' + I.trash + '</button>' : '') +
      '<button class="btn s' + e.team + '" data-act="commit"' + (n > 0 ? '' : ' disabled') + '>' + (editing ? 'Guardar cambios' : (n > 0 ? 'Anotar +' + n : 'Anotar')) + '</button></div>' +
      '</div></div>';
  }

  function winHTML() {
    var g = state.game, t = DL.totals(g.rounds);
    return '<div class="scrim center"><div class="dialog win">' +
      '<div class="trophy">' + I.trophy.replace('<svg ', '<svg style="width:64px;height:64px" ') + '</div>' +
      '<h2>Partida terminada</h2><div class="who">' + esc(tname(g.winner)) + '</div>' +
      '<div class="final">' + t[0] + ' — ' + t[1] + '</div>' +
      '<div class="stack"><button class="btn primary full" data-act="rematch">Revancha</button>' +
      '<button class="btn ghost full" data-act="newgame2">Nueva partida</button>' +
      '<div class="btns" style="margin-top:0"><button class="btn ghost" style="height:52px" data-act="undo">' + I.undo + 'Deshacer</button><button class="btn ghost" style="height:52px" data-act="sharewin">' + I.share + 'Compartir</button></div>' +
      '<button class="btn" style="height:44px;color:var(--muted)" data-act="closewin">Ver marcador</button></div></div></div>';
  }

  function confirmHTML() {
    var c = ui.confirm;
    return '<div class="scrim center"><div class="dialog"><h3 style="margin:0 0 8px">' + esc(c.title) + '</h3><p style="margin:0 0 18px;color:var(--muted);line-height:1.45">' + esc(c.msg) + '</p>' +
      '<div class="btns" style="margin:0"><button class="btn ghost" data-act="cancelconfirm">Cancelar</button><button class="btn primary" data-act="okconfirm">' + esc(c.ok) + '</button></div></div></div>';
  }

  function playerOptions(sel, taken) {
    return state.players.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');
  }

  function setupHTML() {
    var s = ui.setup, slots = s.type === 'pairs' ? 2 : 1;
    function team(i) {
      var f = '';
      for (var k = 0; k < slots; k++) {
        f += '<div class="field"><select data-slot="' + i + '-' + k + '" aria-label="Jugador">' + playerOptions(s.sel[i][k]) + '</select></div>';
      }
      return '<div class="teamset"><div class="lab"><i style="background:' + (i ? 'var(--b)' : 'var(--a)') + '"></i>Equipo ' + (i ? 'B' : 'A') + '</div>' + f +
        '<div class="field"><input type="text" maxlength="24" placeholder="Nombre del equipo (opcional)" data-tname="' + i + '" value="' + esc(s.names[i]) + '"></div></div>';
    }
    return '<div class="scrim"><div class="sheet">' +
      '<div class="head"><h3>Nueva partida</h3><button class="icon-btn" style="color:var(--ink)" data-act="closesheet" aria-label="Cerrar">' + I.close + '</button></div>' +
      '<div class="field"><div class="seg"><button data-act="stype" data-v="pairs" class="' + (s.type === 'pairs' ? 'on' : '') + '">Parejas</button><button data-act="stype" data-v="solo" class="' + (s.type === 'solo' ? 'on' : '') + '">Individual</button></div></div>' +
      '<div class="field"><label>Puntos para ganar</label><div class="chips" style="margin:0 0 8px">' + TARGETS.map(function (n) { return '<button data-act="starget" data-v="' + n + '" class="' + (s.target === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div>' +
      '<input type="number" inputmode="numeric" min="10" max="9999" placeholder="Otra meta" data-custom value="' + (TARGETS.indexOf(s.target) < 0 ? s.target : '') + '"></div>' +
      team(0) + team(1) +
      '<button class="btn primary full" data-act="start">Comenzar</button></div></div>';
  }

  function detailHTML() {
    var h = state.history[ui.detail];
    if (!h) return '';
    var run = DL.running(h.rounds), rows = '';
    h.rounds.forEach(function (r, k) {
      function c(i) { return r.t === i ? '<div class="cell c' + i + '"><b>+' + r.p + '</b><small>' + run[k][i] + '</small></div>' : '<div class="cell none">–</div>'; }
      rows += '<div class="round"><span class="n">' + (k + 1) + '</span>' + c(0) + c(1) + '</div>';
    });
    return '<div class="scrim"><div class="sheet">' +
      '<div class="head"><h3>Detalle de la partida</h3><button class="icon-btn" style="color:var(--ink)" data-act="closesheet" aria-label="Cerrar">' + I.close + '</button></div>' +
      '<div class="hint" style="color:var(--muted);font-size:13px;font-weight:600">' + fmtDate(h.finishedAt || h.startedAt) + ' · Meta ' + h.target + '</div>' +
      '<div class="rtable"><div class="rh"><span>#</span><span>' + esc(h.teams[0].name) + '</span><span>' + esc(h.teams[1].name) + '</span></div>' + rows +
      '<div class="rf"><span></span><span style="color:var(--a)">' + h.scores[0] + '</span><span style="color:var(--b)">' + h.scores[1] + '</span></div></div>' +
      '<p style="margin:6px 2px 12px;font-weight:700">Ganó: ' + esc(h.teams[h.winner].name) + '</p>' +
      '<div class="btns"><button class="btn danger" data-act="delhist" style="flex:0 0 auto" aria-label="Eliminar">' + I.trash + '</button><button class="btn primary" data-act="sharehist">' + I.share + 'Compartir</button></div>' +
      '</div></div>';
  }

  /* ---------- Acciones ---------- */
  function openEntry(team, index) {
    var g = state.game;
    if (index === null || index === undefined) { ui.entry = { team: team, value: '', index: null }; }
    else { ui.entry = { team: g.rounds[index].t, value: String(g.rounds[index].p), index: index }; }
    render();
  }

  function finishChange(justFinished) {
    save();
    if (justFinished) { ui.win = true; tone([523, 659, 784, 1047]); buzz([60, 40, 120]); }
    render();
  }

  function startSetup(from) {
    var g = state.game, type = from ? from.type : state.settings.type, slots = type === 'pairs' ? 2 : 1;
    var ids = state.players.map(function (p) { return p.id; });
    var sel = [[], []], names = ['', ''];
    for (var i = 0; i < 2; i++) for (var k = 0; k < slots; k++) {
      var keep = from && g.teams[i].ids[k];
      sel[i][k] = keep && ids.indexOf(keep) >= 0 ? keep : (ids[i * slots + k] || ids[0]);
    }
    ui.setup = { type: type, target: from ? from.target : state.settings.target, sel: sel, names: names };
    ui.win = false; ui.entry = null;
    render();
  }

  function readSetup() {
    var s = ui.setup;
    var slots = s.type === 'pairs' ? 2 : 1;
    [0, 1].forEach(function (i) {
      s.sel[i] = [];
      for (var k = 0; k < slots; k++) { var el = $('[data-slot="' + i + '-' + k + '"]'); s.sel[i][k] = el ? el.value : null; }
      var n = $('[data-tname="' + i + '"]'); s.names[i] = n ? n.value : '';
    });
    var c = $('[data-custom]');
    if (c && c.value) { var v = parseInt(c.value, 10); if (v > 0) s.target = v; }
  }

  function startGameFromSetup() {
    readSetup();
    var s = ui.setup, all = s.sel[0].concat(s.sel[1]);
    var uniq = all.filter(function (x, i) { return all.indexOf(x) === i; });
    if (uniq.length !== all.length) { toast('Cada jugador solo puede estar una vez'); return; }
    if (s.target < 10) { toast('La meta debe ser de al menos 10 puntos'); return; }
    state.game = DL.newGame(s.type, s.target, [{ ids: s.sel[0], name: s.names[0] }, { ids: s.sel[1], name: s.names[1] }]);
    state.settings.type = s.type; state.settings.target = s.target;
    ui.setup = null; ui.win = false; ui.view = 'game';
    save(); render();
  }

  function askNewGame() {
    var g = state.game;
    if (g.status === 'playing' && g.rounds.length) {
      ui.confirm = { title: '¿Empezar otra partida?', msg: 'La partida en curso no ha terminado y no se guardará en el historial.', ok: 'Descartar y continuar', fn: function () { startSetup(null); } };
      render();
    } else startSetup(g.rounds.length || state.history.length ? g : null);
  }

  function rematch() {
    var g = state.game;
    state.game = DL.newGame(g.type, g.target, g.teams.map(function (t) { return { ids: t.ids.slice(), name: t.name }; }));
    ui.win = false; ui.entry = null;
    save(); render();
    toast('Nueva partida · mismos equipos');
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), d = el.dataset;
    if (act === 'scrim') { if (ev.target === el) { ui.entry = null; ui.setup = null; ui.detail = null; render(); } return; }
    var e = ui.entry;
    switch (act) {
      case 'nav': ui.view = d.v; render(); break;
      case 'settings': ui.view = 'settings'; render(); break;
      case 'about': ui.view = 'about'; render(); break;
      case 'back': ui.view = ui.view === 'about' ? 'settings' : 'game'; render(); break;
      case 'add': openEntry(parseInt(d.t, 10), null); break;
      case 'edit': openEntry(0, parseInt(d.i, 10)); break;
      case 'closesheet': ui.entry = null; ui.setup = null; ui.detail = null; render(); break;
      case 'eteam': e.team = parseInt(d.t, 10); render(); break;
      case 'key': if (e.value.length < 4) { e.value = e.value === '0' ? d.v : e.value + d.v; } if (e.value === '0') e.value = ''; render(); break;
      case 'chip': e.value = String(Math.min(9999, (e.value === '' ? 0 : parseInt(e.value, 10)) + parseInt(d.v, 10))); render(); break;
      case 'bksp': e.value = e.value.slice(0, -1); render(); break;
      case 'clear': e.value = ''; render(); break;
      case 'commit': {
        var n = parseInt(e.value, 10);
        if (!(n > 0)) break;
        var fin = e.index === null ? DL.addRound(state, e.team, n) : DL.editRound(state, e.index, e.team, n);
        ui.entry = null;
        if (!fin) { tone([660]); buzz(25); }
        finishChange(fin);
        break;
      }
      case 'delround': DL.deleteRound(state, e.index); ui.entry = null; finishChange(false); toast('Ronda eliminada'); break;
      case 'undo': if (DL.undo(state)) { ui.win = false; finishChange(false); toast('Última ronda deshecha'); } break;
      case 'newgame': askNewGame(); break;
      case 'newgame2': startSetup(state.game); break;
      case 'rematch': rematch(); break;
      case 'closewin': ui.win = false; render(); break;
      case 'sharewin': shareText(resultText(state.history[0])); break;
      case 'stype': readSetup(); ui.setup.type = d.v; ui.setup.sel = fixSel(ui.setup); render(); break;
      case 'starget': readSetup(); ui.setup.target = parseInt(d.v, 10); render(); break;
      case 'start': startGameFromSetup(); break;
      case 'detail': ui.detail = parseInt(d.i, 10); render(); break;
      case 'sharehist': shareText(resultText(state.history[ui.detail])); break;
      case 'delhist':
        ui.confirm = { title: '¿Eliminar partida?', msg: 'Se quitará del historial y de las posiciones.', ok: 'Eliminar', fn: function () { state.history.splice(ui.detail, 1); ui.detail = null; save(); } };
        render(); break;
      case 'okconfirm': var fn = ui.confirm.fn; ui.confirm = null; fn(); render(); break;
      case 'cancelconfirm': ui.confirm = null; render(); break;
      /* Ajustes */
      case 'color': var p = state.players.filter(function (x) { return x.id === d.id; })[0]; p.color = DL.COLORS[(DL.COLORS.indexOf(p.color) + 1) % DL.COLORS.length]; save(); render(); break;
      case 'addplayer': state.players.push({ id: DL.uid(), name: 'Jugador ' + (state.players.length + 1), color: DL.COLORS[state.players.length % DL.COLORS.length] }); save(); render(); break;
      case 'delplayer':
        if (state.players.length <= 2) { toast('Se necesitan al menos 2 jugadores'); break; }
        if (state.game.teams.some(function (t) { return t.ids.indexOf(d.id) >= 0; }) && state.game.rounds.length && state.game.status === 'playing') { toast('Está en la partida en curso'); break; }
        state.players = state.players.filter(function (x) { return x.id !== d.id; });
        state.game.teams.forEach(function (t) { t.ids = t.ids.filter(function (x) { return x !== d.id; }); });
        save(); render(); break;
      case 'deftype': state.settings.type = d.v; save(); render(); break;
      case 'deftarget': state.settings.target = parseInt(d.v, 10); save(); render(); break;
      case 'togsound': state.settings.sound = !state.settings.sound; save(); render(); if (state.settings.sound) tone([660]); break;
      case 'togvibe': state.settings.vibrate = !state.settings.vibrate; save(); render(); buzz(30); break;
      case 'clearhist':
        ui.confirm = { title: '¿Borrar historial?', msg: 'Se eliminarán todas las partidas guardadas y las posiciones volverán a cero.', ok: 'Borrar', fn: function () { state.history = []; if (state.game.status === 'done') state.game = DL.newGame(state.game.type, state.game.target, state.game.teams); save(); toast('Historial borrado'); } };
        render(); break;
    }
  });

  function fixSel(s) {
    var slots = s.type === 'pairs' ? 2 : 1, ids = state.players.map(function (p) { return p.id; }), out = [[], []];
    for (var i = 0; i < 2; i++) for (var k = 0; k < slots; k++) out[i][k] = s.sel[i][k] || ids[i * slots + k] || ids[0];
    return out;
  }

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.hasAttribute && el.hasAttribute('data-name')) {
      var p = state.players.filter(function (x) { return x.id === el.getAttribute('data-name'); })[0];
      var v = el.value.trim();
      if (p && v) { p.name = v; save(); } else if (p) { el.value = p.name; }
    }
  });

  /* Botón atrás de Android: devuelve true si la app lo consumió. */
  window.handleBack = function () {
    if (ui.confirm) { ui.confirm = null; render(); return true; }
    if (ui.win) { ui.win = false; render(); return true; }
    if (ui.entry || ui.setup || ui.detail !== null) { ui.entry = null; ui.setup = null; ui.detail = null; render(); return true; }
    if (ui.view === 'about') { ui.view = 'settings'; render(); return true; }
    if (ui.view !== 'game') { ui.view = 'game'; render(); return true; }
    return false;
  };

  window.__dominoState = function () { return state; };
  render();
})();
