// Les bugs d'écran trouvés par l'équipe QA et corrigés (docs/testing/qa.md) : une épreuve chacun, jouée par le Saboteur
// (`node tools/qa/saboteur.mjs --only écran`). Ceux des règles du jeu sont dans tests/qa-bugs.test.mjs.
// Chaque épreuve : (T, save) → rien si tout va bien, ou une phrase qui dit ce que le joueur verrait.
import { loadGame } from './browser.mjs';

const game = async (T, raw, lang) => { const p = await T.open(lang); await loadGame(p, raw); await p.waitForTimeout(400); return p; };
// Un navire à vous, libre à quai (arrivé là où il allait, s'ils sont tous en mer).
const FREE = `(st) => { const own = st.ships.filter((x) => x.owner === 0 && !x.seized && !x.lent), s = own.find((x) => x.status === 'port') || own[0]; Object.assign(s, { status: 'port', port: s.port ?? s.voyage.to, voyage: null, busyWhat: null, busyUntil: 0, cargo: null, dark: null, plan: null, order: null, pendingDelivery: null }); return s; }`;

// Les cartes d'opportunités dépliées (repliées d'office quand un panneau les gêne).
const cards = async (p) => { await p.evaluate(() => { window.__app.close(); document.querySelector('.opps-toggle[aria-expanded=false]')?.click(); }); await p.waitForTimeout(400); };

export const SCREENS = {
  'à deux joueurs, celui qui reste après une faillite reprend sa compagnie': async (T) => {
    const p = await T.open();
    const got = await p.evaluate(async () => {
      const app = window.__app; app.newGame({ seed: 5, duration: 0, companies: [{ name: 'Alpha', human: true, homePort: 'rotterdam' }, { name: 'Beta', human: true, homePort: 'singapour' }, { name: 'IA', human: false, homePort: 'houston' }] });
      app.state.companies[1].bankrupt = true; app.ui.activeCompany = 1; app.refresh();
      document.querySelector('#hud-company').click(); await new Promise((ok) => setTimeout(ok, 200)); return app.ui.activeCompany;
    });
    if (got !== 0) return `les commandes restent à la compagnie ${got}, en faillite`;
  },
  'la touche Retour d\'Android ferme une fenêtre sans bloquer les suivantes': async (T, save) => {
    const p = await game(T, save);
    return p.evaluate(async () => {
      const app = window.__app, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), n = () => document.querySelectorAll('.dialog-wrap').length;
      const pay = app.state.payments.find((x) => x.company === 0); if (!pay) return 'aucun paiement dans la sauvegarde : épreuve à revoir';
      app.handleNotes([{ kind: 'payment', company: 0, paymentId: pay.id, shipId: pay.shipId, text: 'Paiement' }]); await wait(500);
      if (!n()) return 'la fenêtre de paiement ne s\'ouvre pas'; window.handleBack(); await wait(500);
      if (n()) return 'Retour ne ferme pas la fenêtre'; if (app.sceneQueue.length) return 'la file des fenêtres reste prise';
      app.handleNotes([{ kind: 'vendetta', company: 0, struck: 'blast', text: 'Explosion' }]); await wait(700); return n() ? null : 'plus aucune fenêtre ne s\'ouvre';
    });
  },
  'Espace, 1, 2 et 3 ne relancent pas le temps derrière une fenêtre': async (T, save) => {
    const p = await game(T, save);
    await p.evaluate(async () => { const app = window.__app; app.setSpeed(0); const pay = app.state.payments.find((x) => x.company === 0); app.handleNotes([{ kind: 'payment', company: 0, paymentId: pay.id, shipId: pay.shipId, text: 'Paiement' }]); await new Promise((ok) => setTimeout(ok, 500)); document.activeElement?.blur(); window.T0 = app.state.t; });
    for (const k of ['1', '2', '3', ' ']) { await p.keyboard.press(k); await p.waitForTimeout(500); const r = await p.evaluate(() => [window.__app.speed, window.__app.state.t - window.T0, document.querySelectorAll('.dialog-wrap').length]); if (r[2] && (r[0] || r[1])) return `touche « ${k} » : vitesse ${r[0]}, ${r[1]} h passées derrière la fenêtre`; }
  },
  'un navire vendu quitte les cartes d\'opportunités': async (T, save) => {
    const p = await game(T, save, 'en'); await cards(p);
    return p.evaluate(async (FREE) => {
      const app = window.__app, st = app.state, s = (0, eval)(FREE)(st), act = await import('./js/sim/actions.js'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), says = () => document.getElementById('opps')?.innerText.split('\n').filter((l) => l.includes(s.name)) || [];
      s.name = 'Zéphyrine'; // chez lui, puis là où une carte le propose
      for (const port of new Set([s.port, ...[...st.lots, ...(st.tenders || [])].map((x) => x.port)])) { s.port = port; st.t += 6; app.refresh(); await wait(500); if (says().length) break; }
      if (!says().length) return 'aucune carte ne nomme le navire : épreuve à revoir';
      const r = app.act(() => act.sellShip(st, app.ctx, s.id)); await wait(400); if (r && r.ok === false) return `vente refusée : ${r.msg}`;
      return says().length ? `vendu, encore proposé : « ${says()[0]} »` : null;
    }, FREE);
  },
  'la marine demande les cargaisons annoncées, même après une vente': async (T, save) => {
    const p = await game(T, save, 'fr');
    return p.evaluate(async () => {
      const app = window.__app, st = app.state, N = await import('./js/sim/navy.js'), act = await import('./js/sim/actions.js'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), c = app.company(); c.advisor.picked = true; c.cash = 2e8; c.debt = 0;
      const look = async () => { app.open('office', null, 'concurrents'); app.refresh(); await wait(80); };
      const R = N.navyRows(st, 0); let at = null;
      for (const y of [...R.seas, ...R.gangs].filter((r) => !r.why)) { app.ui.warTool = 'libere'; app.ui.navyAt = `${y.kind}:${y.at}`; await look(); if (N.navyPlan(st, app.ctx, 0, y.kind, y.at).length === 3) { at = y; break; } }
      if (!at) return 'aucune zone où appeler la marine : épreuve à revoir';
      // Le navire dont le départ change les cargaisons demandées.
      const all = st.ships, { portName } = await import('./js/sim/core.js'), asks = () => N.navyPlan(st, app.ctx, 0, at.kind, at.at).map((k) => `${k.qty} ${portName(k.from)}`).join('|'), was = asks(), s = all.find((q) => { if (q.owner !== 0) return false; st.ships = all.filter((o) => o !== q); const now = asks(); st.ships = all; return now !== was; });
      if (!s) return 'aucune vente ne change la demande : épreuve à revoir'; if (s.status !== 'port') Object.assign(s, { status: 'port', port: s.port ?? s.voyage.to, voyage: null }); Object.assign(s, { cargo: null, busyWhat: null, busyUntil: 0, plan: null, pendingDelivery: null, order: null });
      const sold = act.sellShip(st, app.ctx, s.id); if (sold && sold.ok === false) return `vente refusée : ${sold.msg}`;
      await look(); const lines = document.querySelector('.war-go').innerText.split('\n').map((l) => l.replace(/(\d)\s(?=\d)/g, '$1')), lost = asks().split('|').find((a) => { const [qty, ...from] = a.split(' '); return !lines.some((l) => l.includes(`${qty} t`) && l.includes(from.join(' '))); }); return lost ? `demandé sans être annoncé : ${lost}` : null;
    });
  },
  'quitter pendant la visite d\'un hôte vide l\'écran d\'accueil': async (T, save) => {
    const p = await game(T, save); await p.evaluate(async () => { const { visit } = await import('./js/ui/guestvisit.js'); visit(window.__app, 'lighthouse'); }); await p.waitForTimeout(3000);
    const before = await p.evaluate(() => document.querySelectorAll('.passing').length); await p.evaluate(() => window.__app.toTitle()); await p.waitForTimeout(1500); if (!before) return 'l\'hôte n\'est pas venu : épreuve à revoir';
    const n = await p.evaluate(() => document.querySelectorAll('.passing, .passing-all, .trif, .scene-wrap').length); if (n) return `${n} élément(s) de la partie restent sur l'accueil`;
  },
  'un arbitrage en cours ne dit pas son verdict': async (T, save) => {
    const p = await game(T, save);
    return p.evaluate(async () => {
      const app = window.__app, st = app.state; st.receivables.push({ id: st.nextId++, company: 0, amount: 468765, due: st.t + 24 * 30, label: 'Arbitrage perdu contre Emscher (frais 16 k$)', rep: { kind: 'x' } });
      app.open('fleet'); await new Promise((ok) => setTimeout(ok, 200)); const t = document.querySelector('#panel').innerText; if (!/Arbitrage en cours|Arbitration under way|Arbitration/i.test(t)) return 'l\'arbitrage n\'est pas dans « À recevoir » : épreuve à revoir'; return /perdu contre|lost against|469/.test(t) ? 'le verdict se lit un mois trop tôt' : null;
    });
  },
  'changer de langue change aussi les cartes': async (T, save) => {
    const p = await game(T, save, 'en'); await cards(p);
    return p.evaluate(async () => {
      const { setLang } = await import('./js/i18n.js'), app = window.__app, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), o = () => (document.getElementById('opps')?.innerText || '').replace(/\d+/g, '#').split('\n').map((l) => l.trim()).filter(Boolean);
      if (!o().length) return 'aucune carte : épreuve à revoir'; setLang('fr'); await wait(900); const a = o();
      app.state.t += 6; app.refresh(); await wait(900); const b = o(), old = a.find((l) => !b.includes(l)); return old ? `resté dans l'autre langue : « ${old.slice(0, 120)} »` : null;
    });
  },
  'la vitesse choisie à quai revient au chargement': async (T, save) => {
    const p = await game(T, save);
    const id = await p.evaluate(async (FREE) => { const app = window.__app, s = (0, eval)(FREE)(app.state); app.open('ship', s.id, 'depart'); await new Promise((ok) => setTimeout(ok, 300)); const r = document.querySelector('#panel input[type=range]'); if (!r) return null; r.value = r.min; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); window.MIN = +r.min; return [s.id, +r.min]; }, FREE);
    if (!id) return 'aucun réglage de vitesse à l\'écran : épreuve à revoir';
    const raw = await p.evaluate(() => JSON.stringify(window.__app.state)); await loadGame(p, raw); const v = await p.evaluate(async (id) => { window.__app.form.speed = {}; window.__app.open('ship', id, 'depart'); await new Promise((ok) => setTimeout(ok, 300)); return +document.querySelector('#panel input[type=range]').value; }, id[0]);
    if (Math.abs(v - id[1]) > 0.11) return `réglée à ${id[1]} nœuds, ${v} après chargement`;
  },
  'le journal s\'ouvre l\'été des appels au secours': async (T, save) => {
    const p = await game(T, save, 'en');
    return p.evaluate(async () => {
      const app = window.__app, st = app.state, { CALL } = await import('./js/sim/trident/call.js'), { news } = await import('./js/sim/core.js'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const now = { year: 2030, t0: st.t - 100 * 24, end: st.t + 60 * 24, data: { ...CALL.open(), calls: [{ id: 'appel-1', n: 1, until: st.t - 24, cid: null, over: false }] } };
      const out = CALL.daily(st, now, app.ctx); if (!out.some((x) => x.k === 'callOver' && x.news)) return 'aucun appel fini : épreuve à revoir';
      for (const x of out) if (x.news) news(st, x.news, { kind: 'event' });
      app.close(); try { document.querySelector('.now-tag, #news-new')?.closest('button')?.click(); } catch { /* vu plus bas */ } await wait(500);
      return document.querySelector('.np-mast') ? null : 'le journal ne s\'ouvre plus';
    });
  },
  'les nouvelles de la barre du haut ne passent pas sous la date': async (T) => {
    const { fixture } = await import('./browser.mjs');
    for (const name of ['v11-bundle64', 'v9-bundle57']) {
      const p = await game(T, fixture(name), 'en');
      const over = await p.evaluate(async () => {
        const S = await import('./js/ui/scale.js'), app = window.__app; S.setUiSize('xl'); S.applyScale(); const s = app.state.ships.find((x) => x.owner === app.ui.activeCompany && x.status === 'sea'); if (s) app.ui.selectedShip = s.id; app.company().cash = 123456789; app.refresh();
        const over = () => { const news = [...document.querySelectorAll('.now-row > *')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect().right), date = Math.min(...[...document.querySelectorAll('.hud-time > *')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect().left)); return Math.round(Math.max(0, ...news) - date); };
        // Le tambour du navire s'ouvre d'abord (une seconde ou plus sur un ordinateur chargé), les nouvelles cèdent la place ensuite.
        for (let i = 0; i < 2; i++) { await new Promise((ok) => setTimeout(ok, 4500)); if (over() <= 0) break; } return over();
      });
      if (over > 0) return `${name}, taille très grande : ${over} px sous la date`;
    }
  },
};
