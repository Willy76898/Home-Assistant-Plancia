// Dal modello della casa alla plancia completa. Ogni pagina compare solo se c'e' qualcosa da mostrare.
import * as S from './schede.js';

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'stanza';
const sez = (cards, span) => ({ type: 'grid', cards: cards.filter(Boolean), ...(span ? { column_span: span } : {}) });
const pagina = (title, path, icon, sections, extra = {}) => ({ type: 'sections', title, path, icon, max_columns: 3, dense_section_placement: true, sections: sections.filter(s => s && s.cards.length), ...extra });
const tile = (e, extra = {}) => ({ type: 'tile', entity: e.id, name: e.breve, grid_options: { columns: 6 }, ...extra });
const storia = (titolo, entities, col = 12) => ({ type: 'history-graph', title: titolo, hours_to_show: 24, entities, grid_options: { columns: col } });
const ORDINE = ['luce', 'clima', 'tapparella', 'varco', 'media', 'interruttore', 'delicato', 'ventola', 'aspirapolvere', 'acqua', 'fumo', 'gas', 'potenza', 'telecamera', 'apertura', 'pianta', 'movimento'];
const COMANDI_MAX = 9;

export function costruisci(m, percorso = 'plancia-casa') {
  const vai = p => ({ action: 'navigate', navigation_path: `/${percorso}/${p}` });
  const r = m.ruoli, tutte = m.entita.filter(e => !e.esclusa), per = id => tutte.find(e => e.id === id), attive = new Set(m.stanze.filter(s => s.attiva).map(s => s.nome));
  const usa = tutte.filter(e => e.tipo && (!e.stanza || attive.has(e.stanza))), di = t => usa.filter(e => e.tipo === t);
  const fotoLuce = e => { const s = m.stanze.find(s => s.nome === e.stanza), t = e.testo; return /comodino|abat/.test(t) ? 'luce_comodino' : /giardino/.test(t) ? 'luce_giardino' : /orto\b/.test(t) ? 'luce_orto' : ({ stanza_salotto: 'luce_salotto', cucina: 'cucina', stanza_bagno: 'luce_bagno', luce_camera: 'luce_camera', stanza_studio: 'luce_studio', stanza_cortile: 'luce_esterno' })[s?.foto] ?? (s?.foto?.startsWith('luce_') ? s.foto : s?.esterna ? 'luce_esterno' : 'luce_ingresso'); };
  const fv = [r.fv, r.fv2, r.fv3].filter(Boolean), en = { ...r, fv, ...m.opzioni }, haBatt = r.batt_soc || r.batt_w || r.batt_carica, haEnergia = fv.length || r.rete || r.casa, scena = fv.length > 0 && (r.casa || r.rete);
  const X = S.espressioni(en), nomiFv = fv.map(id => per(id)?.scelto || '');

  // ---------------------------------------------------------- riquadri dell'energia
  const kpi = [
    r.fv_oggi && S.dato({ nome: 'Prodotta oggi', foto: 'pannelli', colore: '#ffbe1a', entity: r.fv_oggi, valore: `it(kwh(${S.q(r.fv_oggi)}), 1) + ' kWh'`, col: 6 }),
    r.casa_oggi && S.dato({ nome: 'Consumata oggi', foto: 'inverter', colore: '#37a6ff', entity: r.casa_oggi, valore: `it(kwh(${S.q(r.casa_oggi)}), 1) + ' kWh'`, col: 6 }),
    r.casa_oggi && r.rete_oggi && S.dato({ nome: 'Autosufficienza oggi', foto: 'batterie', colore: '#2fd04a', entity: r.rete_oggi, prima: `const c = kwh(${S.q(r.casa_oggi)}), g = kwh(${S.q(r.rete_oggi)}), a = c && g != null ? Math.max(0, Math.min(100, 100 * (1 - g / c))) : null;`, valore: "it(a) + '%'", perc: 'a', col: 6 }),
    r.rete_oggi && S.dato({ nome: 'Presi dalla rete oggi', foto: 'traliccio', colore: '#ff4d45', entity: r.rete_oggi, valore: `it(kwh(${S.q(r.rete_oggi)}), 1) + ' kWh'`, col: 6 }),
  ].filter(Boolean);
  const valori = [
    fv.length && S.dato({ nome: 'Fotovoltaico', foto: 'pannelli', colore: '#ffbe1a', entity: fv[0], valore: `pw(${X.FV})` }),
    r.casa && S.dato({ nome: 'Consumo casa', foto: 'inverter', colore: '#37a6ff', entity: r.casa, valore: `pw(${X.HO})` }),
    r.rete && S.dato({ nome: 'Rete elettrica', foto: 'traliccio', colore: '#ff4d45', entity: r.rete, valore: `pw(${X.RI} - ${X.EX})` }),
    r.batt_soc && S.dato({ nome: 'Accumulo', foto: 'batterie', colore: '#12d6a4', entity: r.batt_soc, valore: `it(num(${S.q(r.batt_soc)})) + '%'`, perc: `num(${S.q(r.batt_soc)})` }),
  ].filter(Boolean);
  const semplici = scena ? [] : valori;   // la card animata sta solo nella Home: nella pagina Energia gli stessi dati sono riquadri
  const coppie = l => l.map((c, i) => ({ ...c, grid_options: { ...c.grid_options, columns: l.length % 2 && i === l.length - 1 ? 12 : 6 } }));

  // ---------------------------------------------------------- stanze
  const stanze = m.stanze.filter(s => s.attiva).map(s => {
    const mie = usa.filter(e => e.stanza === s.nome).sort((a, b) => ORDINE.indexOf(a.tipo) - ORDINE.indexOf(b.tipo));
    const cmd = mie.filter(e => ORDINE.includes(e.tipo) && !(e.tipo === 'potenza' && mie.some(x => x !== e && x.dev && x.dev === e.dev && ['interruttore', 'delicato', 'luce'].includes(x.tipo))));
    return { ...s, mie, cmd };
  }).filter(s => s.cmd.length || s.temp || s.umid);
  const usati = new Set(); for (const s of stanze) { let p = `stanza-${slug(s.nome)}`, n = 2; while (usati.has(p)) p = `stanza-${slug(s.nome)}-${n++}`; usati.add(p); s.path = p; }
  const schedaZona = s => { const max = s.cmd.length > COMANDI_MAX ? COMANDI_MAX - 1 : COMANDI_MAX; return S.zona(s, s.cmd.slice(0, max), s.cmd.length > max ? s.cmd.length - max : 0, vai(s.path)); };
  const alta = s => 1 / (S.FOTO[s.foto] || 1.5) + Math.ceil(Math.min(9, s.cmd.length) / 3) * .19;   // stima per pareggiare le colonne
  const colonne = [[], [], []], h = [0, 0, 0]; for (const s of stanze) { const k = h.indexOf(Math.min(...h)); colonne[k].push(schedaZona(s)); h[k] += alta(s); }

  // ---------------------------------------------------------- gruppi
  const persone = tutte.filter(e => e.dom === 'person'), luci = di('luce'), climi = di('clima'), temp = di('temperatura'), media = di('media'), prese = [...di('interruttore'), ...di('delicato')], potenze = di('potenza').filter(e => !Object.values(r).includes(e.id));
  const pile = tutte.filter(e => e.dom === 'sensor' && e.classe === 'battery' && e.unita === '%' && ![r.batt_soc, r.auto_batt].includes(e.id));
  const scene = m.scene.map(per).filter(Boolean).map(e => { const a = S_ASPETTO(e); return S.scenario({ ...e, nome: e.scelto || e.nome }, a.foto, a.colore); });
  const vPers = persone.slice(0, 6).map(e => S.persona(e, persone.length === 1 ? 12 : persone.length === 2 || persone.length === 4 ? 6 : 4));
  const auto = r.auto_batt ? S.auto({ nome: 'Auto', batteria: r.auto_batt, autonomia: r.auto_km, carica: r.auto_carica }) : null;
  const internet = tutte.find(e => e.dom === 'binary_sensor' && e.classe === 'connectivity' && /internet|router|fritz|wan\b|gateway|modem/.test(e.testo));
  const haSic = r.allarme || di('telecamera').length || di('apertura').length || di('movimento').length || di('varco').length || di('acqua').length || di('fumo').length || di('gas').length;

  const testata = S.testata({ meteo: r.meteo, tEst: r.t_est, uEst: '', allarme: r.allarme, vaiSicurezza: vai('sicurezza') });
  const semaforo = S.semaforo({ acqua: di('acqua').map(e => e.id), fumo: di('fumo').map(e => e.id), gas: di('gas').map(e => e.id), aperture: di('apertura').map(e => e.id), guasti: [], pile: pile.map(e => e.id), allarme: r.allarme, soc: r.batt_soc, internet: internet?.id }, haSic ? vai('sicurezza') : vai('sistema'));

  const APP = [[/lavastov|dishwash/, 'lavastoviglie', 'Lavaggio', 'Ferma'], [/lavatri|washing|washer/, 'lavatrice', 'Lavaggio', 'Ferma'], [/asciugatr|dryer/, 'lavatrice', 'Asciuga', 'Ferma'], [/frigo|fridge|freezer|congelat|cantinetta/, 'frigorifero', 'Raffredda', 'A temperatura'], [/\btv\b|televis/, 'tv', 'Accesa', 'Spenta'], [/server|\bnas\b/, 'nas', 'Acceso', 'Spento'], [/console|playstation|xbox/, 'console', 'Accesa', 'Spenta'], [/tapis|treadmill/, 'tapis', 'In uso', 'Fermo']];
  const elettro = potenze.map(e => { const a = APP.find(([re]) => re.test(e.testo)); return a && S.elettro({ ...e, nome: e.breve }, a[1], 'luce', a[2], a[3]); }).filter(Boolean);
  const altrePot = potenze.filter(e => !APP.some(([re]) => re.test(e.testo)));

  const energiaCard = scena ? S.energia(en, nomiFv, potenze.map(e => ({ nome: (e.scelto || e.nome).replace(/\s+(potenza|power)$/i, ''), id: e.id })).slice(0, 40)) : null;

  // ========================================================== PAGINE
  const viste = [];
  viste.push(pagina(m.titolo || 'Casa', 'home', 'mdi:home', [
    sez([testata, semaforo], 3),
    haEnergia ? sez([S.titolo('Energia', 'mdi:flash', vai('energia')), energiaCard, ...semplici, ...(scena ? [] : kpi)], scena ? 2 : 1) : null,
    sez([(r.allarme || vPers.length) && S.titolo(r.allarme && vPers.length ? 'Sicurezza e persone' : r.allarme ? 'Sicurezza' : 'Persone', 'mdi:shield-home', r.allarme ? vai('sicurezza') : null), r.allarme && S.antifurto(r.allarme, vai('sicurezza')), ...vPers,
      ...(scene.length ? [S.titolo('Scenari', 'mdi:palette'), ...scene] : []), ...(auto ? [S.titolo('Auto', 'mdi:car-electric'), auto] : [])]),
    stanze.length ? sez([S.titolo('Stanze', 'mdi:floor-plan')], 3) : null,
    ...colonne.filter(c => c.length).map(c => sez(c)),
  ], { dense_section_placement: false }));

  if (luci.length) {
    const gr = [...stanze.map(s => [s.nome, luci.filter(e => e.stanza === s.nome)]), ['Altre luci', luci.filter(e => !stanze.some(s => s.nome === e.stanza))]].filter(g => g[1].length), ids = S.q(luci.map(e => e.id));
    viste.push(pagina('Luci', 'luci', 'mdi:lightbulb', [
      sez([S.copertina('Luci', 'luce_salotto', `(n => n === 0 ? 'Tutte spente' : n === 1 ? '1 accesa' : n + ' accese')(${ids}.filter(i => on(i)).length)`, null, luci[0].id),
        S.azione('Spegni tutte', 'mdi:lightbulb-off', '#e08a00', 'Spegne tutte le luci di questa pagina', { action: 'perform-action', perform_action: 'homeassistant.turn_off', target: { entity_id: luci.map(e => e.id) }, confirmation: { text: 'Spegnere tutte le luci?' } }, 'full')], 3),
      ...gr.map(([n, l]) => sez([S.titolo(n, 'mdi:lightbulb-group'), ...l.map(e => S.luce(e, fotoLuce(e)))]))]));
  }
  if (climi.length || temp.length) {
    const calde = temp.filter(e => /acqua|boiler|puffer|caldaia|accumulo|mandata|ritorno|water|solare|collettor/.test(e.testo) && !/locale|stanza|ambiente/.test(e.testo)), aria = stanze.filter(s => s.temp && !calde.some(e => e.id === s.temp));
    const freddo = e => (e.attr?.hvac_modes || []).some(x => ['cool', 'dry', 'fan_only', 'heat_cool'].includes(x)) || /condiz|split|\bac\b|climatizz/.test(e.testo);
    viste.push(pagina('Clima', 'clima', 'mdi:thermometer', [
      climi.length ? sez([S.titolo('Climatizzazione', 'mdi:thermostat'), ...climi.map(e => S.clima({ ...e, breve: e.stanza || e.breve }, m.stanze.find(s => s.nome === e.stanza)?.temp, freddo(e)))]) : null,
      aria.length || r.t_est ? sez([S.titolo('Temperature', 'mdi:thermometer'), ...aria.map(s => S.termo(s.nome, s.foto, s.temp, s.umid, s.esterna ? S.ESTERNO : S.INTERNO, s.esterna ? -5 : 10, s.esterna ? 38 : 32)), r.t_est && !aria.some(s => s.temp === r.t_est) && S.termo('Esterno', 'stanza_cortile', r.t_est, '', S.ESTERNO, -5, 38)]) : null,
      calde.length ? sez([S.titolo('Acqua e impianto', 'mdi:water-boiler'), ...calde.map(e => S.termo(e.scelto || e.nome, /puffer|accumulo/.test(e.testo) ? 'puffer' : /solar|pannell|collett/.test(e.testo) ? 'pannelli' : 'acqua', e.id, '', S.ACQUA, 10, 95))]) : null,
      aria.length ? sez([S.titolo('Ultime 24 ore', 'mdi:chart-line'), storia('Temperature', aria.slice(0, 8).map(s => ({ entity: s.temp, name: s.nome }))), aria.some(s => s.umid) && storia('Umidità', aria.filter(s => s.umid).slice(0, 8).map(s => ({ entity: s.umid, name: s.nome })))]) : null]));
  }
  if (haEnergia || m.prefs) {
    const curve = [...fv, r.casa, r.rete, r.batt_w].filter(Boolean).map(entity => ({ entity, name: { [r.casa]: 'Casa', [r.rete]: 'Rete', [r.batt_w]: 'Accumulo' }[entity] || (fv.length > 1 ? `Fotovoltaico ${fv.indexOf(entity) + 1}` : 'Fotovoltaico') }));
    viste.push(pagina('Energia', 'energia', 'mdi:flash', [
      valori.length ? sez([S.titolo('Adesso', 'mdi:flash'), ...coppie(valori)]) : null,
      kpi.length ? sez([S.titolo('Oggi', 'mdi:calendar-today'), ...coppie(kpi)]) : null,
      sez([S.titolo('Ultime 24 ore', 'mdi:chart-line'), curve.length && storia('Potenza', curve, 'full'), r.batt_soc && storia('Carica accumulo', [{ entity: r.batt_soc, name: 'Carica' }], 'full')], 2),
      m.prefs ? sez([S.titolo('Per periodo', 'mdi:calendar-range'), { type: 'energy-date-selection', grid_options: { columns: 'full' } }, { type: 'energy-distribution', grid_options: { columns: 12 } }, { type: 'energy-usage-graph', grid_options: { columns: 12 } }, { type: 'energy-devices-graph', grid_options: { columns: 'full' } }], 2) : null], { max_columns: 2 }));
  }
  if (prese.length || potenze.length) viste.push(pagina('Prese', 'prese', 'mdi:power-plug', [
    elettro.length ? sez([S.titolo('Elettrodomestici', 'mdi:washing-machine'), ...elettro]) : null,
    prese.length ? sez([S.titolo('Prese e interruttori', 'mdi:power-plug'), ...prese.map(e => tile({ ...e, breve: e.scelto || e.nome }, e.tipo === 'delicato' ? { tap_action: { action: 'more-info' }, icon_tap_action: { action: 'more-info' } } : {}))]) : null,
    altrePot.length ? sez([S.titolo('Consumi', 'mdi:flash'), ...altrePot.slice(0, 40).map(e => tile({ ...e, breve: e.scelto || e.nome }))]) : null]));
  if (haSic) {
    const spie = (t, f, o) => di(t).map(e => S.spia({ ...e, nome: e.scelto || e.nome }, f(e), o)), stF = e => m.stanze.find(s => s.nome === e.stanza)?.foto || 'luce_ingresso';
    viste.push(pagina('Sicurezza', 'sicurezza', 'mdi:shield-home', [
      r.allarme ? sez([S.titolo('Antifurto', 'mdi:shield-home'), S.antifurto(r.allarme), { type: 'alarm-panel', entity: r.allarme, grid_options: { columns: 12 } }]) : null,
      di('acqua').length + di('fumo').length + di('gas').length ? sez([S.titolo('Acqua, fumo e gas', 'mdi:water-alert'), ...spie('acqua', stF, { acceso: 'PERDITA!', spento: 'Asciutto', colore: '#ff3b35', lampo: '.9s' }), ...spie('fumo', stF, { acceso: 'FUMO!', spento: 'Tutto bene', colore: '#ff3b35', lampo: '.9s' }), ...spie('gas', stF, { acceso: 'GAS!', spento: 'Tutto bene', colore: '#ff3b35', lampo: '.9s' })]) : null,
      di('apertura').length ? sez([S.titolo('Porte e finestre', 'mdi:door-open'), ...spie('apertura', e => /finestr|window/.test(e.testo) ? 'tapparella' : 'scena_porta', { acceso: 'Aperta', spento: 'Chiusa' })]) : null,
      di('movimento').length ? sez([S.titolo('Movimento', 'mdi:motion-sensor'), ...spie('movimento', stF, { acceso: 'Movimento', spento: 'Tutto fermo' })]) : null,
      di('varco').length ? sez([S.titolo('Cancelli e serrature', 'mdi:gate'), ...di('varco').map(e => tile({ ...e, breve: e.scelto || e.nome }, { tap_action: { action: 'more-info' }, icon_tap_action: { action: 'more-info' } }))]) : null,
      di('telecamera').length ? sez([S.titolo('Telecamere', 'mdi:cctv'), ...di('telecamera').map(e => ({ type: 'picture-entity', entity: e.id, name: e.scelto || e.nome, show_state: false, camera_view: 'auto', grid_options: { columns: 12 } }))]) : null]));
  }
  if (media.length) viste.push(pagina('Media', 'media', 'mdi:play-circle', [sez([S.copertina('Musica e TV', 'tv_on', `(n => n ? n + ' in riproduzione' : 'Niente in riproduzione')(${S.q(media.map(e => e.id))}.filter(i => states[i]?.state === 'playing').length)`, null, media[0].id)], 3), ...media.slice(0, 18).map(e => sez([{ type: 'media-control', entity: e.id, name: e.scelto || e.nome, grid_options: { columns: 12 } }]))]));

  // sistema: consumi del computer, pile, aggiornamenti, backup
  const sis = [['CPU', /processor use|cpu (usage|percent|utili)|utilizzo cpu/], ['Memoria', /memory (use|usage).*percent|memory (use|usage)|utilizzo memoria|ram usage/], ['Disco', /disk (use|usage)|utilizzo disco/]].map(([n, re]) => [n, tutte.find(e => e.dom === 'sensor' && e.unita === '%' && re.test(e.testo))?.id]).filter(x => x[1]);
  const agg = tutte.filter(e => e.dom === 'update'), bk = tutte.filter(e => e.dom === 'sensor' && /backup/.test(e.testo) && e.classe === 'timestamp');
  viste.push(pagina('Sistema', 'sistema', 'mdi:server', [
    sis.length || bk.length || internet ? sez([S.titolo('Home Assistant', 'mdi:home-assistant'), sis.length && S.anelli('Server', 'server', sis), internet && tile({ ...internet, breve: 'Internet' }), ...bk.map(e => tile({ ...e, breve: e.scelto || e.nome }))]) : null,
    pile.length ? sez([S.titolo('Pile dei dispositivi', 'mdi:battery'), ...pile.slice(0, 40).map(e => tile({ ...e, breve: e.scelto || e.nome }))]) : null,
    agg.length ? sez([S.titolo('Aggiornamenti da fare', 'mdi:package-up'), ...agg.slice(0, 60).map(e => ({ ...tile({ ...e, breve: e.scelto || e.nome }), visibility: [{ condition: 'state', entity: e.id, state: 'on' }] }))]) : null]));
  if (!viste.at(-1).sections.length) viste.pop();

  // una pagina per ogni stanza: si apre toccando la testata della scheda, non compare nel menu in alto
  for (const s of stanze) {
    const g = [['Luci', 'mdi:lightbulb', ['luce']], ['Clima', 'mdi:thermostat', ['clima', 'ventola']], ['Tapparelle e aperture', 'mdi:window-shutter', ['tapparella', 'varco', 'apertura']], ['Prese e apparecchi', 'mdi:power-plug', ['interruttore', 'delicato', 'aspirapolvere', 'potenza']], ['Musica e TV', 'mdi:play-circle', ['media']], ['Sensori', 'mdi:gauge', ['temperatura', 'umidita', 'acqua', 'fumo', 'gas', 'movimento', 'pianta']], ['Telecamere', 'mdi:cctv', ['telecamera']]];
    viste.push(pagina(s.nome, s.path, s.icona, [
      sez([S.copertina(s.nome, s.foto, s.luci.length ? `(n => n === 0 ? 'Luci spente' : n === 1 ? '1 luce accesa' : n + ' luci accese')(${S.q(s.luci)}.filter(i => on(i)).length)` : "''", vai('home'), s.temp || s.luci[0] || s.cmd[0]?.id)], 3),
      ...g.map(([n, i, t]) => { const l = s.mie.filter(e => t.includes(e.tipo)); return l.length ? sez([S.titolo(n, i), ...l.map(e => e.tipo === 'luce' ? S.luce(e, fotoLuce(e)) : e.tipo === 'telecamera' ? { type: 'picture-entity', entity: e.id, show_state: false, camera_view: 'auto', grid_options: { columns: 12 } } : e.tipo === 'clima' ? { type: 'thermostat', entity: e.id, name: e.breve, grid_options: { columns: 12 } } : tile(e, ['varco', 'delicato'].includes(e.tipo) ? { tap_action: { action: 'more-info' }, icon_tap_action: { action: 'more-info' } } : e.tipo === 'tapparella' ? { features: [{ type: 'cover-open-close' }] } : {}))]) : null; }),
      s.temp ? sez([S.titolo('Ultime 24 ore', 'mdi:chart-line'), storia('Temperatura', [{ entity: s.temp, name: s.nome }]), s.umid && storia('Umidità', [{ entity: s.umid, name: s.nome }])]) : null], { subview: true, back_path: `/${percorso}/home` }));
  }
  return { title: m.titolo || 'Casa', views: viste };
}
import { aspettoScena as S_ASPETTO } from './riconosci.js';
