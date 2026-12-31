/* Lógica pura del marcador de dominó (sin DOM, probada con node). */
(function (root) {
  'use strict';

  var COLORS = ['#2f6fdb', '#d9558f', '#1f9d55', '#8bc34a', '#1f2a56', '#9b30c8',
    '#e23fd0', '#d32f2f', '#2a9db5', '#c9b400', '#6ec6e8', '#7a5545'];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // La segunda columna es opcional para leer las partidas v1.
  function pointsFor(r,i) { return r.t === i ? r.p : (r.other || 0); }

  function savePair(state,index,a,b) {
    var g=state.game;
    if (!g || (index===null ? g.status==='done' : !g.rounds[index])) return false;
    if (![a,b].every(function(n){return Number.isInteger(n) && n>=0 && n<=9999;}) || !(a+b)) return false;
    var r=a ? {t:0,p:a} : {t:1,p:b};
    if (a && b) r.other=b;
    if (index===null) g.rounds.push(r);
    else g.rounds[index]=r;
    return sync(state);
  }

  function localDay(ts) {
    var d=new Date(ts);
    return [d.getFullYear(),('0'+(d.getMonth()+1)).slice(-2),('0'+d.getDate()).slice(-2)].join('-');
  }

  function totals(rounds) {
    var t = [0, 0];
    for (var i = 0; i < rounds.length; i++) for (var side=0;side<2;side++) t[side]+=pointsFor(rounds[i],side);
    return t;
  }

  /** Acumulado después de cada ronda: [[a,b], ...] */
  function running(rounds) {
    var t = [0, 0], out = [];
    for (var i = 0; i < rounds.length; i++) {
      for (var side=0;side<2;side++) t[side]+=pointsFor(rounds[i],side);
      out.push([t[0], t[1]]);
    }
    return out;
  }

  function teamLabel(team, players) {
    if (team.name && team.name.trim()) return team.name.trim();
    var names = team.ids.map(function (id) {
      for (var i = 0; i < players.length; i++) if (players[i].id === id) return players[i].name;
      return '?';
    });
    return names.join(' & ');
  }

  function newGame(type, target, teams) {
    return {
      id: uid(), type: type, target: target, teams: teams,
      rounds: [], status: 'playing', startedAt: Date.now(), finishedAt: null, winner: null
    };
  }

  /** Ganador según puntos (null si nadie alcanzó la meta). */
  function winnerOf(game) {
    var t = totals(game.rounds);
    if (t[0] >= game.target && t[0] >= t[1]) return 0;
    if (t[1] >= game.target) return 1;
    return null;
  }

  function snapshot(game, players) {
    var t = totals(game.rounds);
    return {
      id: game.id, type: game.type, target: game.target,
      teams: game.teams.map(function (tm) {
        return {
          ids: tm.ids.slice(),
          name: teamLabel(tm, players),
          players: tm.ids.map(function (id) {
            for (var i = 0; i < players.length; i++) if (players[i].id === id) return players[i].name;
            return '?';
          })
        };
      }),
      rounds: game.rounds.map(function (r) { return Object.assign({},r); }),
      scores: t, winner: game.winner,
      startedAt: game.startedAt, finishedAt: game.finishedAt
    };
  }

  /**
   * Recalcula el estado del juego tras cambiar rondas y mantiene el historial
   * coherente. Devuelve true si la partida acaba de terminar.
   */
  function sync(state) {
    var g = state.game;
    if (!g) return false;
    var w = winnerOf(g);
    var justFinished = false;
    if (w !== null) {
      if (g.status !== 'done') { g.status = 'done'; g.finishedAt = Date.now(); justFinished = true; }
      g.winner = w;
      var snap = snapshot(g, state.players);
      var idx = indexOfHistory(state.history, g.id);
      if (idx >= 0) state.history[idx] = snap; else state.history.unshift(snap);
    } else {
      if (g.status === 'done') { g.status = 'playing'; g.finishedAt = null; g.winner = null; }
      var j = indexOfHistory(state.history, g.id);
      if (j >= 0) state.history.splice(j, 1);
    }
    return justFinished;
  }

  function indexOfHistory(h, id) {
    for (var i = 0; i < h.length; i++) if (h[i].id === id) return i;
    return -1;
  }

  function addRound(state, team, points) {
    var g = state.game;
    points = Math.floor(Number(points));
    if (!g || g.status === 'done' || !(points > 0) || (team !== 0 && team !== 1)) return false;
    g.rounds.push({ t: team, p: points });
    return sync(state);
  }

  function editRound(state, index, team, points) {
    var g = state.game;
    points = Math.floor(Number(points));
    if (!g || !g.rounds[index] || !(points > 0)) return false;
    g.rounds[index] = { t: team, p: points };
    return sync(state);
  }

  function deleteRound(state, index) {
    var g = state.game;
    if (!g || !g.rounds[index]) return false;
    g.rounds.splice(index, 1);
    sync(state);
    return true;
  }

  function undo(state) {
    var g = state.game;
    if (!g || !g.rounds.length) return false;
    g.rounds.pop();
    sync(state);
    return true;
  }

  /** Posiciones: victorias/derrotas por jugador, derivadas del historial. */
  function leaderboard(history, players) {
    var map = {};
    players.forEach(function (p) {
      map[p.id] = { id: p.id, name: p.name, color: p.color, wins: 0, losses: 0 };
    });
    history.forEach(function (h) {
      if (h.winner === null || h.winner === undefined) return;
      h.teams.forEach(function (tm, ti) {
        tm.ids.forEach(function (id) {
          if (!map[id]) return;
          if (ti === h.winner) map[id].wins++; else map[id].losses++;
        });
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (a.losses !== b.losses) return a.losses - b.losses;
      return a.name.localeCompare(b.name);
    });
  }

  var api = {
    pointsFor: pointsFor, savePair: savePair, localDay: localDay,
    COLORS: COLORS, uid: uid, totals: totals, running: running, teamLabel: teamLabel,
    newGame: newGame, winnerOf: winnerOf, snapshot: snapshot, sync: sync,
    addRound: addRound, editRound: editRound, deleteRound: deleteRound, undo: undo,
    leaderboard: leaderboard
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DL = api;
})(typeof window !== 'undefined' ? window : this);
