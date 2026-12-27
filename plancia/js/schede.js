// Le schede fotografiche della plancia: ogni funzione restituisce la configurazione di una card.
// Serve solo button-card. Tutti i nomi arrivano da fuori e vengono sempre "ripuliti" con esc().

export const IMG = '/local/plancia/foto/';
export const FOTO = { acqua: 1.5, amplificatore: 1.5, antifurto_allarme: 1.5, antifurto_guasto: 1.5, antifurto_inserito: 1.5, antifurto_ok: 1.5, auto: 1.5, batterie: 1.5, camino_off: 1.5, camino_on: 1.5, cancello: 1.5, clima_off: 1.5, clima_on: 1.5, console: 1.5, cucina: 1.5, frigorifero: 1.5, inverter: 1.5, lavastoviglie_off: 1.5, lavastoviglie_on: 1.5, lavatrice_off: 1.5, lavatrice_on: 1.5, luce_bagno: 1, luce_camera: 1, luce_comodino: 1, luce_esterno: 1, luce_giardino: 1, luce_ingresso: 1, luce_orto: 1, luce_salotto: 1, luce_studio: 1, nas: 1.5, pannelli: 1.5, pianta_fiore: 1.5, presa: 1.5, puffer: 1.5, router: 1.5, scena_alba: 1, scena_notte: 1, scena_porta: 1, server: 1.5, stanza_bagno: 1, stanza_caldaia: 1, stanza_cortile: 1, stanza_salotto: 1, stanza_studio: 1, tapis: 1.5, tapparella: 1.5, telecamera: 1.5, termosifone: 1.5, traliccio: 1.5, tv_off: 1.5, tv_on: 1.5 };

// ------------------------------------------------------------ piccole funzioni che finiscono dentro le card
const AIUTI = {
  num: "const num = id => { const s = states[id]?.state; return s == null || String(s).trim() === '' || !Number.isFinite(Number(s)) ? null : Number(s); };",
  wat: "const wat = id => { const v = num(id), u = String(states[id]?.attributes?.unit_of_measurement ?? ''); return v == null ? null : u === 'kW' ? v * 1000 : u === 'MW' ? v * 1e6 : v; };",
  kwh: "const kwh = id => { const v = num(id), u = String(states[id]?.attributes?.unit_of_measurement ?? ''); return v == null ? null : u === 'Wh' ? v / 1000 : u === 'MWh' ? v * 1000 : v; };",
  it: "const it = (v, d = 0) => v == null ? '—' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });",
  pw: "const pw = v => v == null ? '—' : Math.abs(v) >= 1000 ? it(v / 1000, 2) + ' kW' : it(v) + ' W';",
  on: "const on = id => states[id]?.state === 'on';",
  ko: "const ko = id => ['unavailable', 'unknown', undefined].includes(states[id]?.state);",
  esc: "const esc = s => String(s ?? '').replace(/[&<>\"']/g, c => '&#' + c.charCodeAt(0) + ';');",
};
const SERVE = { pw: ['it'], wat: ['num'], kwh: ['num'] };
export const q = v => JSON.stringify(v ?? null).replace(/</g, '\\u003c');   // valore dentro il codice JS di una card

export function js(corpo) {
  const usa = new Set(Object.keys(AIUTI).filter(k => new RegExp(`\\b${k}\\(`).test(corpo)));
  for (const k of [...usa]) (SERVE[k] || []).forEach(d => usa.add(d));
  const testa = Object.keys(AIUTI).filter(k => usa.has(k)).map(k => AIUTI[k]).join('\n');
  return '[[[\n' + (testa ? testa + '\n' : '') + corpo.trim() + '\n]]]';
}
export const uno = e => js(`return ${e};`);

export const INFO = { action: 'more-info' }, NIENTE = { action: 'none' };
export const url = f => `url('${IMG}${f}.jpg')`;
const st = o => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => ({ [k]: v }));

const BASE = `ha-card { container-type: inline-size; }
#container { position: static !important; }
#container > div { white-space: normal; overflow: visible; }
#container ha-icon { display: inline-flex; }
`;
const FERMO = '@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }';

export function card(campi, css, { entity, stile, fstile, aree = '"b"', cols = 'minmax(0,1fr)', col = 12, tap, hold, griglia, variabili, timer } = {}) {
  const c = { type: 'custom:button-card' };
  if (entity) c.entity = entity;
  Object.assign(c, { show_name: false, show_icon: false, show_state: false, tap_action: tap || NIENTE, hold_action: hold || NIENTE });
  if (timer) c.update_timer = timer;
  if (variabili) c.variables = variabili;
  c.custom_fields = campi;
  c.styles = {
    card: [...st({ padding: '12px', 'border-radius': '18px', overflow: 'hidden', position: 'relative' }), ...st(stile || {})],
    grid: [...st({ 'grid-template-areas': aree, 'grid-template-columns': cols, 'grid-template-rows': 'auto' }), ...st(griglia || {})],
  };
  if (fstile) c.styles.custom_fields = Object.fromEntries(Object.entries(fstile).map(([k, v]) => [k, st(v)]));
  c.extra_styles = BASE + css.trim() + '\n' + FERMO;
  c.grid_options = { columns: col };
  return c;
}
export const dentro = c => { const k = structuredClone(c); delete k.grid_options; return { card: k, do_not_eval: true }; };
export const titolo = (testo, icona, vista) => ({ type: 'heading', heading: testo, icon: icona, heading_style: 'title', ...(vista ? { tap_action: vista } : {}) });

// ------------------------------------------------------------ foto
const PHOTO = `
#ph { position: absolute !important; inset: 0; z-index: 0; overflow: hidden !important; }
#ph i { position: absolute; inset: 0; background-size: cover; background-position: center; }
#ph .a { background-image: var(--img); filter: var(--fa, none); transition: filter .9s; }
#ph .b { background-image: var(--img2); opacity: var(--on); transition: opacity .9s; }
#ph .s { background: linear-gradient(180deg, #07101c8c, #07101c1f 38%, #07101ce0); }
#container { flex: 1 1 auto !important; height: 100% !important; align-content: end !important; }
#container > div:not(#ph):not(.fx) { position: relative; z-index: 2; }
.nm { font-size: 13.5px; font-weight: 650; line-height: 1.25; } .l { font-size: 12px; line-height: 1.3; color: #e6ecf4; } .v { font-size: 22px; font-weight: 700; line-height: 1.15; }
`;
// foto intera a destra, sfumata verso il testo; dietro, la stessa foto sfocata
const INT = PHOTO + `
#ph::before { content: ''; position: absolute; inset: -18px; background: var(--img) center / cover; filter: blur(15px) brightness(.72); }
#ph .a, #ph .b, #ph .z { left: auto; right: 0; height: 100%; width: var(--w, auto); aspect-ratio: var(--ar, 1.5); max-width: 100%; -webkit-mask: linear-gradient(90deg, transparent, #000 32%); mask: linear-gradient(90deg, transparent, #000 32%); }
#ph .s { background: linear-gradient(90deg, #07101cb3, #07101c66 45%, transparent 74%), linear-gradient(0deg, #07101ca6, transparent 50%); }
@container (max-width: 200px) { #ph .a, #ph .b { background-size: contain; background-repeat: no-repeat; background-position: center 30%; -webkit-mask: none; mask: none; } #ph .s { background: linear-gradient(0deg, #07101cf2, #07101cb3 34%, #07101c1f 68%); } }
`;
const CEN = INT + `
#ph .a, #ph .b { right: calc(50% - var(--w) / 2); -webkit-mask: linear-gradient(90deg, transparent, #000 22% 78%, transparent); mask: linear-gradient(90deg, transparent, #000 22% 78%, transparent); }
@container (max-width: 200px) { #ph .a, #ph .b { right: 0; -webkit-mask: none; mask: none; } }
`;
const PH1 = '<i class="a"></i><i class="s"></i>', PH2 = '<i class="a"></i><i class="b"></i><i class="s"></i>';
const foto = (f, f2, h = 112) => ({
  height: h ? `${h}px` : null, 'box-sizing': 'border-box', padding: '10px 12px', color: '#ffffff', border: 'none', background: '#141b26', 'text-shadow': '0 1px 3px #000000cc',
  '--primary-text-color': '#ffffff', '--secondary-text-color': '#e6ecf4', '--img': url(f), '--img2': f2 ? url(f2) : null, '--ar': String(FOTO[f]), '--w': h ? `${Math.round(h * FOTO[f])}px` : null });
const SX = { 'text-align': 'left' };

export const INTERNO = [[17, 'Freddo', '#4db2ff'], [19.5, 'Fresco', '#22c3e6'], [24.5, 'Ideale', '#2fd04a'], [27, 'Caldo', '#ff9a1f'], [999, 'Molto caldo', '#ff4d45']];
export const ESTERNO = [[3, 'Gelo', '#4db2ff'], [12, 'Freddo', '#22c3e6'], [26, 'Mite', '#2fd04a'], [32, 'Caldo', '#ff9a1f'], [999, 'Molto caldo', '#ff4d45']];
export const ACQUA = [[35, 'Fredda', '#4db2ff'], [45, 'Tiepida', '#22c3e6'], [75, 'Calda', '#2fd04a'], [90, 'Molto calda', '#ff9a1f'], [999, 'Bollente', '#ff4d45']];

// ------------------------------------------------------------ testata: cielo, ora, meteo
export function testata({ meteo, tEst, uEst, allarme, vaiSicurezza }) {
  const W = q(meteo);
  const scena = js(`
const night = states['sun.sun']?.state === 'below_horizon';
const w = states[${W}]?.state ?? '';
const low = Number(states['sun.sun']?.attributes?.elevation ?? 30) < 8;
const snow = /snow/.test(w), rain = /rain|pour|hail|lightning/.test(w), grey = snow || rain || /^cloudy|fog/.test(w);
const pic = night ? (grey ? 'notte_nubi' : 'notte') : snow ? 'neve' : rain ? 'pioggia' : grey ? 'coperto' : low ? 'tramonto' : /partly|wind/.test(w) ? 'nubi' : 'sereno';
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let h = \`<i class="pic" style="background-image:url('${IMG}cielo_\${pic}.jpg')"></i>\`;
if (pic === 'notte') h += many(14, i => \`<i class="star" style="left:\${(i * 37) % 97}%;top:\${(i * 23) % 60}%;animation-delay:\${(i % 7) * -.7}s"></i>\`) + '<i class="shoot"></i>';
if (pic === 'sereno') h += '<i class="flare"></i>';
if (/fog/.test(w)) h += '<i class="mist"></i>';
if (rain) h += many(w === 'pouring' ? 44 : 26, i => \`<i class="rain" style="left:\${(i * 29) % 100}%;animation-delay:-\${(i * .13) % .9}s"></i>\`);
if (snow) h += many(26, i => \`<i class="snow" style="left:\${(i * 29) % 100}%;animation-delay:\${-(i * .7) % 7}s"></i>\`);
if (/lightning/.test(w)) h += '<i class="flash"></i>';
return \`<div class="sky">\${h}<i class="veil"></i></div>\`;`);
  const sin = js(`
const d = new Date(), h = d.getHours();
const hi = h < 5 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
const g = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
return \`<div class="hi">\${hi}\${user?.name ? ', ' + esc(user.name) : ''}</div><div class="clock">\${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</div><div class="sub">\${g[0].toUpperCase() + g.slice(1)}</div>\`;`);
  const des = js(`
const names = { 'sunny': 'Sereno', 'clear-night': 'Sereno', 'partlycloudy': 'Poco nuvoloso', 'cloudy': 'Nuvoloso', 'rainy': 'Pioggia', 'pouring': 'Pioggia forte', 'fog': 'Nebbia', 'hail': 'Grandine', 'lightning': 'Temporale', 'lightning-rainy': 'Temporale', 'snowy': 'Neve', 'snowy-rainy': 'Nevischio', 'windy': 'Ventoso', 'windy-variant': 'Ventoso', 'exceptional': 'Allerta meteo' };
const w = states[${W}];
const t = num(${q(tEst)}) ?? w?.attributes?.temperature ?? null, u = num(${q(uEst)}) ?? w?.attributes?.humidity ?? null;
const s = [names[w?.state], u == null ? null : 'umidità ' + it(Number(u)) + '%'].filter(Boolean).join(' · ');
return t == null ? \`<div class="sub">\${s}</div>\` : \`<div class="temp">\${it(Number(t), 1)}°</div><div class="sub">\${s}</div>\`;`);
  const sole = js(`
const hm = a => { const d = new Date(states['sun.sun']?.attributes?.[a] ?? NaN); return isNaN(d) ? null : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
const night = states['sun.sun']?.state === 'below_horizon', o = hm(night ? 'next_rising' : 'next_setting');
return o == null ? '' : \`<span class="chip"><ha-icon icon="\${night ? 'mdi:weather-sunset-up' : 'mdi:weather-sunset-down'}"></ha-icon>\${night ? 'Alba' : 'Tramonto'} \${o}</span>\`;`);
  let css = `
#scene { position: absolute !important; inset: 0; pointer-events: none; }
.sky, .sky > .pic, .veil, .flash, .mist { position: absolute; inset: 0; overflow: hidden; }
.sky > .pic { inset: -4%; background-size: cover; background-position: center 40%; animation: pan 60s ease-in-out infinite alternate; }
.veil { background: linear-gradient(90deg, #06101fb3, #06101f33 45%, #06101f33 60%, #06101fb3); }
.hi { font-size: 15px; } .clock { font-size: 48px; font-weight: 650; line-height: 1.05; } .temp { font-size: 40px; font-weight: 650; line-height: 1.1; } .sub { font-size: 13px; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 99px; background: #0b1526b8; font-size: 13px; font-weight: 500; } .chip ha-icon { --mdc-icon-size: 17px; }
.flare { position: absolute; left: 2%; top: -40%; width: 260px; height: 260px; border-radius: 50%; background: radial-gradient(circle, #fff3b0aa, #ffd34d33 45%, transparent 70%); animation: breath 6s ease-in-out infinite; }
.star { position: absolute; width: 2.5px; height: 2.5px; border-radius: 50%; background: #fff; animation: tw 4s ease-in-out infinite; }
.shoot { position: absolute; left: 30%; top: 12%; width: 110px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, #fff); opacity: 0; animation: shoot 13s ease-in infinite; }
.mist { background: linear-gradient(0deg, #dfe6eeaa, transparent); animation: breath 9s ease-in-out infinite; }
.rain { position: absolute; top: -24px; width: 1.5px; height: 20px; background: linear-gradient(transparent, #dcecff); opacity: .75; animation: fall .9s linear infinite; }
.snow { position: absolute; top: -8px; width: 5px; height: 5px; border-radius: 50%; background: #fff; opacity: .9; animation: fall 7s linear infinite; }
.flash { background: #fff; opacity: 0; animation: flash 7s linear infinite; }
@keyframes pan { from { transform: translateX(-2%); } to { transform: translateX(2%) scale(1.05); } } @keyframes breath { 50% { transform: scale(1.1); } } @keyframes tw { 50% { opacity: .15; } }
@keyframes shoot { 0%, 92% { transform: rotate(18deg) translateX(0); opacity: 0; } 94% { opacity: 1; } 100% { transform: rotate(18deg) translateX(420px); opacity: 0; } }
@keyframes fall { to { transform: translateY(260px); } } @keyframes flash { 0%, 94%, 97%, 100% { opacity: 0; } 95% { opacity: .45; } 98% { opacity: .25; } }
`;
  const campi = { scene: scena, l: sin, r: des, c: sole };
  if (allarme) {
    campi.al = dentro(card({ b: js(`${ALM(allarme)}\nreturn \`<ha-icon icon="\${a[3]}"></ha-icon><span>\${a[0]}</span>\`;`) }, `
#b { display: flex !important; align-items: center; justify-content: center; gap: 8px; } #b ha-icon { --mdc-icon-size: 24px; width: 24px; height: 24px; margin: 0; color: var(--c); flex: none; } #b span { display: none; font-size: 13px; font-weight: 550; white-space: nowrap; }
@container (min-width: 120px) { #b span { display: inline; } #b ha-icon { --mdc-icon-size: 20px; width: 20px; height: 20px; } }
@keyframes batte { 50% { background: #b3211f; } }`, { entity: allarme, tap: vaiSicurezza || INFO, hold: INFO,
      stile: { height: '42px', padding: '0 8px', 'border-radius': '99px', border: '1.5px solid var(--c)', background: '#0b1526d9', color: '#ffffff', 'text-shadow': 'none', '--c': js(`${ALM(allarme)}\nreturn a[2];`), animation: js(`return states[${q(allarme)}]?.state === 'triggered' ? 'batte 1s ease-in-out infinite' : 'none';`) } }));
    css += '#al { position: absolute !important; right: 14px; bottom: 11px; width: 42px; z-index: 2; overflow: visible !important; } #c { padding-right: 50px; }\n@container (min-width: 640px) { #al { width: 218px; } #c { padding-right: 226px; } }';
  }
  return card(campi, css, { entity: meteo || 'sun.sun', aree: '"l r" "c c"', cols: 'minmax(0,1fr) auto', col: 'full', tap: meteo ? INFO : NIENTE, timer: '20s',
    stile: { background: '#1b2b45', color: '#ffffff', border: 'none', padding: '16px 18px', 'text-shadow': '0 1px 4px #000000b0' }, griglia: { 'row-gap': '14px', 'align-items': 'center' },
    fstile: { l: { ...SX, 'z-index': 1 }, r: { 'text-align': 'right', 'z-index': 1 }, c: { display: 'flex', 'flex-wrap': 'wrap', gap: '8px', 'z-index': 1, 'text-shadow': 'none', 'min-height': '32px' } } });
}

// antifurto: [titolo, sottotitolo, colore, icona, foto, attivo]. Blu inserito, grigio disinserito, arancione guasto, rosso solo allarme
const ALM = e => `const s = states[${q(e)}]?.state;
const a = s === 'triggered' ? ['ALLARME IN CORSO', 'Controlla subito la casa', '#ff4d45', 'mdi:alarm-light', 'antifurto_allarme', 1]
  : [undefined, 'unavailable', 'unknown'].includes(s) ? ['Antifurto non raggiungibile', 'La centralina non risponde', '#ff9a1f', 'mdi:shield-off', 'antifurto_guasto', 1]
  : /^armed/.test(s) ? ['Antifurto inserito', ({ armed_home: 'In casa', armed_away: 'Fuori casa', armed_night: 'Notte', armed_vacation: 'Vacanza' })[s] ?? 'Casa protetta', '#4db2ff', 'mdi:home-lock', 'antifurto_inserito', 1]
  : /arming|pending/.test(s) ? ['Antifurto in attesa', 'Cambio di stato in corso', '#ffbe1a', 'mdi:timer-sand', 'antifurto_guasto', 1]
  : ['Antifurto disinserito', 'Tocca per i comandi', '#8b95a1', 'mdi:home-lock-open', 'antifurto_ok', 0];`;
export function antifurto(e, tap) {
  return card({ ph: '<i class="a"></i><i class="s"></i><b></b><b></b>', b: js(`${ALM(e)}\nreturn \`<div class="v"><u></u>\${a[0]}</div><div class="l">\${a[1]}</div>\`;`) }, INT + `
#ph b { position: absolute; right: calc(var(--w) * .5); top: 50%; width: 46px; height: 46px; margin: -23px; border-radius: 50%; border: 2px solid var(--c); opacity: 0; animation: var(--an); } #ph b + b { animation-delay: -1.5s; }
.v { font-size: 18px; } .v u { display: inline-block; width: 11px; height: 11px; margin-right: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 12px 3px var(--c); }
@keyframes ping { from { opacity: .9; transform: scale(.6); } to { transform: scale(2.6); opacity: 0; } }`, { entity: e, tap: tap || INFO, hold: INFO, fstile: { b: SX },
    stile: { ...foto('antifurto_ok', null, 132), padding: '14px 16px', '--img': js(`${ALM(e)}\nreturn "url('${IMG}" + a[4] + ".jpg')";`), '--c': js(`${ALM(e)}\nreturn a[2];`), '--an': js(`${ALM(e)}\nreturn a[5] ? 'ping 3s ease-out infinite' : 'none';`), 'box-shadow': js(`${ALM(e)}\nreturn a[5] ? 'inset 0 0 0 2px ' + a[2] : 'none';`) } });
}

// ------------------------------------------------------------ semaforo della casa
export function semaforo({ acqua = [], fumo = [], gas = [], guasti = [], aperture = [], pile = [], allarme, soc, internet }, tap) {
  const avvisi = js(`
const a = [], add = (lv, icon, text) => a.push({ lv, icon, text });
const nome = i => esc(states[i]?.attributes?.friendly_name ?? i);
if (${q(allarme)} && states[${q(allarme)}]?.state === 'triggered') add(3, 'mdi:alarm-light', 'ALLARME ANTIFURTO');
if (${q(allarme)} && ko(${q(allarme)})) add(2, 'mdi:shield-off', 'Antifurto non raggiungibile');
${q(acqua)}.forEach(i => { if (on(i)) add(3, 'mdi:pipe-leak', 'Acqua: ' + nome(i)); });
${q(fumo)}.forEach(i => { if (on(i)) add(3, 'mdi:smoke-detector-variant-alert', 'Fumo: ' + nome(i)); });
${q(gas)}.forEach(i => { if (on(i)) add(3, 'mdi:gas-cylinder', 'Gas: ' + nome(i)); });
${q(guasti)}.forEach(i => { if (on(i)) add(2, 'mdi:alert', nome(i)); });
if (${q(internet)} && states[${q(internet)}]?.state === 'off') add(2, 'mdi:web-off', 'Internet assente');
const soc = num(${q(soc)});
if (soc != null && soc < 15) add(3, 'mdi:battery-alert', 'Accumulo quasi scarico'); else if (soc != null && soc < 25) add(2, 'mdi:battery-20', 'Accumulo basso');
const low = ${q(pile)}.filter(i => num(i) != null && num(i) < 15).length;
if (low) add(1, 'mdi:battery-alert-variant-outline', low === 1 ? '1 pila scarica' : low + ' pile scariche');
const ap = ${q(aperture)}.filter(i => on(i)).length;
if (ap) add(1, 'mdi:window-open-variant', ap === 1 ? '1 porta o finestra aperta' : ap + ' porte o finestre aperte');
a.sort((x, y) => y.lv - x.lv);
return { list: a, top: a[0]?.lv ?? 0 };`);
  return card({ b: js(`
const { list, top } = variables.avvisi;
const head = [['mdi:check-circle', 'Tutto a posto', 'Nessun avviso attivo'], ['mdi:information', 'Tutto regolare', 'Piccole cose da fare'], ['mdi:alert', 'Attenzione', 'Qualcosa da controllare'], ['mdi:alert-octagon', 'Intervieni subito', 'Problema importante']][top];
return \`<div class="big"><ha-icon icon="\${head[0]}"></ha-icon></div><div class="tx"><div class="t1">\${head[1]}</div><div class="t2">\${head[2]}</div></div><div class="ls">\${list.map(x => \`<span class="p l\${x.lv}"><ha-icon icon="\${x.icon}"></ha-icon>\${x.text}</span>\`).join('')}</div>\`;`) }, `
#b { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; text-align: left; }
.big { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: var(--c); position: relative; } .big ha-icon { --mdc-icon-size: 26px; }
.big::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--c); animation: ring var(--sp) ease-out infinite; }
.t1 { font-size: 17px; font-weight: 650; } .t2 { font-size: 12.5px; color: var(--secondary-text-color); } .ls { display: flex; flex-wrap: wrap; gap: 6px; flex: 1 1 260px; }
.p { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 99px; font-size: 13px; font-weight: 500; background: color-mix(in srgb, var(--k) 18%, transparent); border: 1px solid color-mix(in srgb, var(--k) 55%, transparent); } .p ha-icon { --mdc-icon-size: 17px; color: var(--k); }
.l3 { --k: #dc3c3d; animation: allerta 1.3s ease-in-out infinite; } .l2 { --k: #f0a000; } .l1 { --k: #338ced; }
@keyframes ring { to { transform: scale(1.7); opacity: 0; } } @keyframes allerta { 50% { background: color-mix(in srgb, var(--k) 45%, transparent); } }`, { variabili: { avvisi }, col: 'full', tap,
    stile: { '--c': uno("['#0aac23', '#338ced', '#e08a00', '#dc3c3d'][variables.avvisi.top]"), '--sp': uno("['4s', '4s', '2.2s', '1s'][variables.avvisi.top]"), border: '1px solid color-mix(in srgb, var(--c) 55%, transparent)',
      background: 'linear-gradient(90deg, color-mix(in srgb, var(--c) 16%, var(--ha-card-background, var(--card-background-color, #fff))), var(--ha-card-background, var(--card-background-color, #fff)) 70%)' } });
}

// ------------------------------------------------------------ zona: una scheda per stanza
const MODI = "{ cool: ['Raffresca', '#4db2ff'], heat: ['Riscalda', '#ff7a33'], dry: ['Deumidifica', '#12d6a4'], fan_only: ['Ventola', '#12d6a4'], heat_cool: ['Automatico', '#ffbe1a'], auto: ['Automatico', '#ffbe1a'] }";

/** Descrive un comando dentro una zona: icona, colore, testo di stato e cosa succede toccandolo. */
export function comando(e) {
  const E = q(e.id), k = { nome: e.breve, icona: e.icona, colore: '#37a6ff', testo: `on(${E}) ? 'Acceso' : 'Spento'`, x: `on(${E})`, tap: INFO, tieni: false };
  const cambia = { action: 'toggle' }, conferma = { action: 'toggle', confirmation: { text: `${e.breve}: confermi?` } };
  switch (e.tipo) {
    case 'luce': return { ...k, colore: '#ffbe1a', testo: `on(${E}) ? 'Accesa' + (b => b == null ? '' : ' ' + Math.round(b / 2.55) + '%')(states[${E}]?.attributes?.brightness) : 'Spenta'`, tap: cambia };
    case 'clima': return { ...k, coloreJs: `return (${MODI})[states[${E}]?.state]?.[1] ?? '#8b95a1';`, testo: `((${MODI})[states[${E}].state]?.[0] ?? 'Spento') + (a => a == null || states[${E}].state === 'off' ? '' : ' ' + it(Number(a), 1) + '°')(states[${E}].attributes.temperature)`, x: `states[${E}].state !== 'off'` };
    case 'tapparella': return { ...k, colore: '#22c3e6', testo: `({ open: 'Aperta', closed: 'Chiusa', opening: 'Si apre', closing: 'Si chiude' })[states[${E}].state] ?? '—'`, x: `states[${E}].state !== 'closed'`, tap: INFO };
    case 'varco': return { ...k, colore: '#ff9a1f', testo: e.dom === 'cover' ? `({ open: 'Aperto', closed: 'Chiuso', opening: 'Si apre', closing: 'Si chiude' })[states[${E}].state] ?? '—'` : e.dom === 'lock' ? `states[${E}].state === 'locked' ? 'Chiusa' : 'Aperta'` : `on(${E}) ? 'In movimento' : 'Fermo'`,
      x: e.dom === 'cover' ? `states[${E}].state !== 'closed'` : e.dom === 'lock' ? `states[${E}].state !== 'locked'` : `on(${E})`, hold: conferma, tieni: true };
    case 'delicato': return { ...k, hold: conferma, tieni: true };
    case 'interruttore': case 'ventola': return { ...k, tap: cambia };
    case 'media': return { ...k, colore: '#b48cff', testo: `({ playing: 'In riproduzione', paused: 'In pausa', on: 'Acceso', idle: 'Pronto' })[states[${E}].state] ?? 'Spento'`, x: `['playing', 'paused', 'on'].includes(states[${E}].state)` };
    case 'aspirapolvere': return { ...k, colore: '#12d6a4', testo: `({ cleaning: 'Pulisce', docked: 'Alla base', returning: 'Rientra', paused: 'In pausa', error: 'Errore' })[states[${E}].state] ?? 'Fermo'`, x: `states[${E}].state === 'cleaning'` };
    case 'potenza': return { ...k, testo: `wat(${E}) > 10 ? 'In uso ' + pw(wat(${E})) : 'Fermo'`, x: `wat(${E}) > 10` };
    case 'telecamera': return { ...k, colore: '#2fd04a', testo: "'Guarda'", x: 'true' };
    case 'acqua': case 'fumo': case 'gas': return { ...k, colore: '#ff4d45', testo: `on(${E}) ? 'ALLARME' : 'Tutto bene'`, x: `on(${E})` };
    case 'apertura': return { ...k, colore: '#ff9a1f', testo: `on(${E}) ? 'Aperta' : 'Chiusa'`, x: `on(${E})` };
    case 'movimento': return { ...k, colore: '#ff9a1f', testo: `on(${E}) ? 'Movimento' : 'Tutto fermo'`, x: `on(${E})` };
    case 'pianta': return { ...k, coloreJs: `return (num(${E}) ?? 99) < 25 ? '#ff9a1f' : '#2fd04a';`, testo: `it(num(${E})) + '%' + (num(${E}) < 25 ? ' da annaffiare' : '')`, x: 'true' };
    default: return { ...k, testo: `esc(states[${E}].state)`, x: 'false' };
  }
}
function pulsante(e) {
  const k = comando(e), E = q(e.id);
  return card({ b: js(`const n = ko(${E});
return \`<span class="g \${!n && (${k.x}) ? 'x' : ''}"><ha-icon icon="${k.icona}"></ha-icon></span><div class="n">\${esc(${q(k.nome)})}</div><div class="q">\${n ? 'non raggiungibile' : ${k.testo}}</div>${k.tieni ? '<div class="q z">tieni premuto</div>' : ''}\`;`) }, `
.g { display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #ffffff1f; color: #e6ecf4; transition: background .5s; } .g ha-icon { --mdc-icon-size: 19px; width: 19px; height: 19px; margin: 0; }
.g.x { background: var(--c); color: #07101c; animation: ring 2.6s ease-out infinite; } @keyframes ring { 0% { box-shadow: 0 0 0 0 var(--c); } 100% { box-shadow: 0 0 0 9px transparent; } }
.n { font-size: 12.5px; font-weight: 650; line-height: 1.2; margin-top: 3px; overflow-wrap: anywhere; } .q { font-size: 11px; line-height: 1.25; color: #d5dfeb; } .q.z { font-size: 10px; color: #aebccd; }`, { entity: e.id, tap: k.tap, hold: k.hold || INFO,
    stile: { height: '100%', 'box-sizing': 'border-box', 'min-height': '70px', padding: '6px 3px', 'border-radius': '14px', color: '#ffffff', 'text-shadow': 'none', background: '#0b1526c7', '--c': k.coloreJs ? js(k.coloreJs) : k.colore,
      border: uno(`!ko(${E}) && (${k.x}) ? '1.5px solid var(--c)' : '1.5px solid #ffffff24'`), opacity: uno(`ko(${E}) ? .55 : 1`) } });
}
export function zona(stanza, comandi, altri, vai) {
  const { nome, foto: f, temp, umid, esterna } = stanza, luci = stanza.luci || [], lu = q(luci), scala = esterna ? ESTERNO : INTERNO;
  const n = comandi.length + (altri ? 1 : 0), per = n <= 1 ? 1 : n === 2 || n === 4 ? 2 : 3;
  const dx = temp ? `const t = num(${q(temp)}), u = num(${q(umid)});\nconst z = t == null ? '#8b95a1' : ${JSON.stringify(scala.map(r => [r[0], r[2]]))}.find(r => t < r[0])[1];\nreturn \`<div class="tp"><u style="--z:\${z}"></u>\${it(t, 1)}°</div>\${u == null ? '' : '<div class="zs">umidità ' + it(u) + '%</div>'}\`;`
    : umid ? `return '<div class="zs">umidità ' + it(num(${q(umid)})) + '%</div>';` : "return '';";
  const testa = card({ l: js(`const acc = ${lu}.filter(i => on(i)).length;\nconst s = ${luci.length} === 0 ? '' : acc === 0 ? 'Luci spente' : acc === 1 ? '1 luce accesa' : acc + ' luci accese';\nreturn \`<div class="zn">\${esc(${q(nome)})}</div><div class="zs">\${s}</div>\`;`), r: js(dx) }, `
.zn { font-size: clamp(16px, 6.4cqw, 21px); font-weight: 700; line-height: 1.15; } .zs { font-size: 12.5px; line-height: 1.35; color: #eef3f9; } .tp { font-size: clamp(18px, 8cqw, 27px); font-weight: 700; line-height: 1.1; white-space: nowrap; }
.tp u { display: inline-block; width: 9px; height: 9px; margin-right: 7px; vertical-align: middle; border-radius: 50%; background: var(--z); box-shadow: 0 0 9px 2px var(--z); }`, { entity: temp || luci[0] || comandi[0]?.id || umid, aree: '"l r"', cols: 'minmax(0,1fr) auto', tap: vai, griglia: { 'column-gap': '8px', 'align-items': 'start' }, fstile: { l: SX, r: { 'text-align': 'right' } },
    stile: { padding: '2px 4px', border: 'none', 'border-radius': '12px', background: 'none', 'box-shadow': 'none', color: '#ffffff', 'text-shadow': '0 1px 4px #000000e6' } });
  const campi = { ph: '<i class="a"></i><i class="lu"></i><i class="s"></i>', h: dentro(testa) }, celle = [];
  comandi.forEach((e, i) => { campi[`c${i}`] = dentro(pulsante(e)); celle.push(`c${i}`); });
  if (altri) {
    campi.cx = dentro(card({ b: `<span class="g"><ha-icon icon="mdi:dots-horizontal"></ha-icon></span><div class="n">Altri ${altri}</div><div class="q">apri la stanza</div>` }, `
.g { display: inline-grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: #ffffff1f; } .g ha-icon { --mdc-icon-size: 19px; width: 19px; height: 19px; } .n { font-size: 12.5px; font-weight: 650; margin-top: 3px; } .q { font-size: 11px; color: #d5dfeb; }`,
    { tap: vai, stile: { height: '100%', 'box-sizing': 'border-box', 'min-height': '70px', padding: '6px 3px', 'border-radius': '14px', color: '#ffffff', 'text-shadow': 'none', background: '#0b1526c7', border: '1.5px solid #ffffff24' } })); celle.push('cx');
  }
  const righe = []; for (let i = 0; i < celle.length; i += per) righe.push(celle.slice(i, i + per));
  // l'ultima riga riempie sempre tutta la larghezza: si lavora su 6 colonne
  const aree = [Array(6).fill('h'), ...righe.map(r => r.flatMap(c => Array(6 / r.length).fill(c)))].map(r => `"${r.join(' ')}"`).join(' ');
  const acc = `${lu}.some(i => on(i))`;
  return card(campi, PHOTO + `
#container { align-content: stretch !important; align-items: stretch !important; height: auto !important; min-height: calc((100cqw + 20px) / var(--ar) - 20px); } #container > div { min-width: 0; } #container > div:not(#ph) > * { display: block; height: 100%; }
#h { min-height: 42cqw; } #h > * { height: auto !important; }
#ph::before { content: ''; position: absolute; inset: -18px; background: var(--img) center / cover; filter: blur(16px) brightness(.45); }
#ph .a { bottom: auto; height: auto; aspect-ratio: var(--ar); background-size: 100% 100%; -webkit-mask: linear-gradient(#000 78%, transparent); mask: linear-gradient(#000 78%, transparent); }
#ph .lu { background: radial-gradient(circle at 50% 26%, #ffcf6e8c, transparent 62%); mix-blend-mode: screen; opacity: var(--on); transition: opacity .9s; }
#ph .s { background: linear-gradient(180deg, #07101cc7, #07101c40 26%, #07101c14 45%, #07101cb3); }`, { aree, cols: 'repeat(6, minmax(0,1fr))', griglia: { gap: '6px', 'grid-template-rows': '1fr' + ' auto'.repeat(righe.length) },
    stile: { ...foto(f, null, 0), padding: '10px', '--on': uno(`${acc} ? 1 : 0`), '--fa': uno(`${acc} ? 'brightness(1.1) saturate(1.05)' : 'brightness(.88) saturate(.85)'`), 'box-shadow': uno(`${acc} ? 'inset 0 0 0 2px #ffbe1a' : 'none'`) } });
}

// ------------------------------------------------------------ schede singole
export function luce(e, f, col = 4) {
  const E = q(e.id);
  return card({ ph: '<i class="a"></i><i class="w"></i><i class="s"></i>', b: js(`return \`<div class="nm">\${esc(${q(e.breve)})}</div><div class="l">\${ko(${E}) ? 'Non raggiungibile' : on(${E}) ? 'Accesa' : 'Spenta'}</div>\`;`) }, INT + `
#ph .w { background: radial-gradient(circle at 50% 30%, #ffcf6e99, transparent 62%); mix-blend-mode: screen; opacity: var(--on); transition: opacity .9s; animation: var(--an); }
@keyframes flick { 0%, 100% { filter: brightness(1); } 45% { filter: brightness(.55); } 60% { filter: brightness(.85); } }`, { entity: e.id, col, tap: { action: 'toggle' }, hold: INFO,
    stile: { ...foto(f, null, 138), padding: '8px 6px', '--on': uno(`on(${E}) ? 1 : 0`), '--fa': uno(`on(${E}) ? 'brightness(1.35) saturate(1.1)' : ko(${E}) ? 'grayscale(1) brightness(.4)' : 'brightness(.6) saturate(.5)'`), '--an': uno(`on(${E}) ? 'flick 4.5s ease-in-out infinite' : 'none'`), 'box-shadow': uno(`on(${E}) ? 'inset 0 0 0 2px #ffbe1a' : 'none'`) } });
}
export function clima(e, temp, freddo) {
  const E = q(e.id), modo = js(`const s = states[${E}]?.state;\nreturn s === 'off' ? ['Spento', '#8b95a1', 0] : [...((${MODI})[s] ?? ['Non disponibile', '#8b95a1']), (${MODI})[s] ? 1 : 0];`);
  return card({ ph: freddo ? PH2 : PH1, air: freddo ? Array.from({ length: 8 }, (_, n) => `<i style="left:${Math.round(9 + n * 10.5)}%;animation-delay:-${((n * .47) % 2.2).toFixed(2)}s"></i>`).join('') : '',
    t: js(`const c = states[${E}]?.attributes?.current_temperature, t = num(${q(temp)}) ?? (c == null ? null : Number(c));\nreturn \`<div class="nm">\${esc(${q(e.breve)})}</div><div class="v">\${it(t, 1)}°</div>\`;`),
    s: js(`const set = states[${E}]?.attributes?.temperature;\nreturn \`<div class="l"><b>\${variables.m[0]}\${variables.m[2] && set != null ? ' a ' + it(Number(set), 1) + '°' : ''}</b></div>\`;`) }, PHOTO + `
#container { align-content: space-between !important; } #ph .a, #ph .b { filter: brightness(.82); } #ph .s { background: linear-gradient(180deg, #07101cc7, #07101c00 40%, #07101c00 55%, #07101ce6); }
.v { font-size: 30px; } #s b { color: #fff; font-size: 13.5px; }
#air { position: absolute !important; z-index: 1; left: 5%; right: 5%; top: 56%; height: 44%; opacity: var(--ai); transition: opacity 1s; pointer-events: none; overflow: hidden !important; }
#air i { position: absolute; top: -45%; width: 7%; height: 55%; border-radius: 40%; background: linear-gradient(180deg, transparent, var(--c), transparent); filter: blur(3px); opacity: .8; animation: blow 2.2s linear infinite; }
@keyframes blow { to { transform: translateY(290%) skewX(-10deg); opacity: 0; } }`, { entity: e.id, variabili: { m: modo }, aree: '"t" "s"', col: 6, tap: INFO, fstile: { t: SX, s: SX },
    stile: { ...foto(freddo ? 'clima_off' : 'termosifone', freddo ? 'clima_on' : null, 160), '--c': uno('variables.m[1]'), '--on': uno('variables.m[2]'), '--ai': uno('variables.m[2]'), 'box-shadow': uno("variables.m[2] ? 'inset 0 0 0 2px ' + variables.m[1] : 'none'") } });
}
export function termo(nome, f, temp, umid, scala = INTERNO, lo = 10, hi = 32) {
  const T = q(temp), z = js(`const t = num(${T});\nif (t == null) return ['n/d', '#8b95a1'];\nconst x = ${JSON.stringify(scala)}.find(r => t < r[0]);\nreturn [x[1], x[2]];`);
  return card({ ph: PH1, tb: '<div class="tube"><div class="hg"></div></div>', b: js(`const u = num(${q(umid)});\nreturn \`<div class="nm">\${esc(${q(nome)})}</div><div class="v">\${it(num(${T}), 1)}°</div><div class="l"><b>\${variables.z[0]}</b>\${u == null ? '' : ' · ' + it(u) + '%'}</div>\`;`) }, INT + `
#ph .s { background: linear-gradient(90deg, #07101cd9, #07101c59); }
@container (max-width: 200px) { #ph .a { background-position: center; background-size: cover; -webkit-mask: linear-gradient(90deg, transparent, #000 50%); mask: linear-gradient(90deg, transparent, #000 50%); } #ph .s { background: linear-gradient(90deg, #07101cd9, #07101c40); } }
.tube { position: relative; width: 10px; height: 74px; border-radius: 9px; background: #00000080; box-shadow: 0 0 0 1px #ffffff59; overflow: hidden; }
.hg { position: absolute; left: 0; right: 0; bottom: 0; height: var(--h); border-radius: 9px; background: var(--c); box-shadow: 0 0 10px var(--c); transition: height 1.5s, background 1.5s; }
.hg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, transparent, #ffffffb3, transparent); animation: up 3s ease-in-out infinite; }
@keyframes up { from { transform: translateY(100%); } to { transform: translateY(-100%); } }`, { entity: temp, variabili: { z }, aree: '"tb b"', cols: '10px minmax(0,1fr)', col: 6, tap: INFO, griglia: { 'column-gap': '12px', 'align-items': 'center' }, fstile: { b: SX, tb: { overflow: 'visible' } },
    stile: { ...foto(f, null, 104), '--c': uno('variables.z[1]'), '--h': uno(`Math.max(6, Math.min(100, 100 * ((num(${T}) ?? ${lo}) - ${lo}) / ${hi - lo})) + '%'`) } });
}
/** Riquadro con un numero grande. valore, sotto e perc sono espressioni JS. */
export function dato({ nome, foto: f, colore, entity, valore, sotto = "''", perc, prima = '', col = 6, tap }) {
  return card({ ph: PH1 + '<i class="sw"></i>', b: js(`${prima}\nreturn \`<div class="l">\${esc(${q(nome)})}</div><div class="v">\${${valore}}</div><div class="l">\${${sotto}}</div>\`;`), bar: '<div class="fi"></div>' }, INT + `
#ph .sw { background: linear-gradient(105deg, transparent 44%, #ffffff3d 50%, transparent 56%); background-size: 250% 100%; animation: sweep 7s ease-in-out infinite; }
#bar { position: absolute !important; left: 0; right: 0; bottom: 0; height: 6px; background: #0000008a; } .fi { height: 100%; width: var(--p); background: var(--c); box-shadow: 0 0 10px var(--c); transition: width 1.2s; }
@keyframes sweep { 0%, 40% { background-position: 120% 0; } 100% { background-position: -60% 0; } }`, { entity, col, tap: tap || INFO, hold: INFO, fstile: { b: SX }, stile: { ...foto(f, null, 118), padding: '10px 12px 14px', '--c': colore.includes('return') ? js(colore) : colore, '--p': perc ? js(`${prima}\nreturn Math.max(0, Math.min(100, ${perc} ?? 0)) + '%';`) : '100%' } });
}
export function spia(e, f, { acceso, spento, colore = '#ff9a1f', lampo = '1.6s' }) {
  const E = q(e.id);
  return card({ ph: PH1 + '<i class="scan"></i>', b: js(`return \`<div class="nm">\${esc(${q(e.nome)})}</div><div class="l"><u></u>\${ko(${E}) ? 'Non raggiungibile' : on(${E}) ? ${q(acceso)} : ${q(spento)}}</div>\`;`) }, INT + `
.l u { display: inline-block; width: 8px; height: 8px; margin-right: 5px; border-radius: 50%; background: var(--c); box-shadow: 0 0 8px 2px var(--c); }
#ph .scan { background: linear-gradient(180deg, transparent, var(--c)); height: 45%; bottom: auto; opacity: 0; animation: var(--an); } @keyframes scan { from { transform: translateY(-100%); opacity: .75; } to { transform: translateY(240%); opacity: .75; } }`, { entity: e.id, col: 4, tap: INFO,
    stile: { ...foto(f, null, 120), padding: '8px 6px', '--c': uno(`ko(${E}) ? '#8b95a1' : on(${E}) ? '${colore}' : '#2fd04a'`), '--an': uno(`on(${E}) ? 'scan ${lampo} linear infinite' : 'none'`), 'box-shadow': uno(`on(${E}) ? 'inset 0 0 0 2px var(--c)' : 'none'`) } });
}
export function persona(e, col = 4) {
  const E = q(e.id);
  return card({ i: js(`const pic = states[${E}]?.attributes?.entity_picture;\nreturn pic ? \`<div class="av" style="background-image:url('\${esc(pic)}')"></div>\` : \`<div class="av">\${esc(${q((e.breve[0] || '?').toUpperCase())})}</div>\`;`),
    b: js(`const s = states[${E}]?.state;\nconst t = s === 'home' ? 'In casa' : s === 'not_home' ? 'Fuori' : !s || s === 'unknown' || s === 'unavailable' ? 'n/d' : esc(s);\nreturn \`<div class="nm">\${esc(${q(e.breve)})}</div><div class="l">\${t}</div>\`;`) }, `
.av { width: 46px; height: 46px; margin: 0 auto; border-radius: 50%; display: grid; place-items: center; font-size: 20px; font-weight: 650; background: color-mix(in srgb, var(--c) 25%, transparent) center / cover; box-shadow: 0 0 0 3px var(--c); filter: var(--fl); animation: var(--an); }
#i { overflow: visible !important; } .nm { font-size: 13px; font-weight: 600; } .l { font-size: 11.5px; color: var(--secondary-text-color); }
@keyframes home { 50% { box-shadow: 0 0 0 3px var(--c), 0 0 14px 5px color-mix(in srgb, var(--c) 45%, transparent); } }`, { entity: e.id, aree: '"i" "b"', col, tap: INFO, griglia: { 'row-gap': '8px' },
    stile: { padding: '14px 4px 12px', '--c': uno(`states[${E}]?.state === 'home' ? '#0aac23' : '#8b95a1'`), '--fl': uno(`states[${E}]?.state === 'home' ? 'none' : 'grayscale(1)'`), '--an': uno(`states[${E}]?.state === 'home' ? 'home 3.5s ease-in-out infinite' : 'none'`) } });
}
export function scenario(e, f, colore) {
  const E = q(e.id);
  return card({ ph: '<i class="a"></i><i class="sw"></i><i class="s"></i>', b: js(`return \`<div class="nm">\${esc(${q(e.nome)})}</div><div class="l">\${on(${E}) ? 'In corso…' : 'Tocca per avviare'}</div>\`;`) }, CEN + `
#ph .s { background: linear-gradient(180deg, transparent 35%, #07101ce6); } #ph .sw { background: linear-gradient(105deg, transparent 40%, var(--c) 50%, transparent 60%); background-size: 250% 100%; opacity: var(--on); animation: sweep 1.3s linear infinite; }
@keyframes sweep { from { background-position: 130% 0; } to { background-position: -60% 0; } }`, { entity: e.id, col: 4, hold: INFO, tap: { action: 'perform-action', perform_action: `${e.dom}.turn_on`, target: { entity_id: e.id }, confirmation: { text: `Avviare «${e.nome}»?` } },
    stile: { ...foto(f, null, 132), padding: '8px 6px', '--c': colore, '--on': uno(`on(${E}) ? 1 : 0`), 'border-bottom': `3px solid ${colore}` } });
}
/** Elettrodomestico: la foto passa da spento ad acceso secondo i watt. */
export function elettro(e, f, fx, acceso, spento) {
  const E = q(e.id), due = FOTO[f + '_on'];
  return card({ ph: `<i class="a"></i>${due ? '<i class="b"></i>' : ''}<i class="z ${fx}"></i><i class="s"></i>`, b: js(`const w = wat(${E});\nreturn \`<div class="nm"><u></u>\${esc(${q(e.nome)})}</div><div class="l"><b>\${w == null ? 'Non raggiungibile' : w > 10 ? ${q(acceso)} + ' · ' + pw(w) : ${q(spento)}}</b></div>\`;`) }, INT + `
#ph .z { opacity: var(--on); } .nm u { display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 50%; background: var(--c); box-shadow: 0 0 9px 2px var(--c); }
#ph .luce { mix-blend-mode: screen; background: radial-gradient(closest-side, #8fc2ff80, transparent); animation: tv 4s ease-in-out infinite; }
@keyframes tv { 20% { filter: brightness(.5); } 45% { filter: brightness(1.2); } 70% { filter: brightness(.7); } }`, { entity: e.id, col: 6, tap: INFO, fstile: { b: SX },
    stile: { ...foto(due ? f + '_off' : f, due ? f + '_on' : null, 140), '--on': uno(`(wat(${E}) ?? 0) > 10 ? 1 : 0`), '--fa': uno(`wat(${E}) == null ? 'grayscale(1) brightness(.6)' : 'none'`), '--c': js(`const w = wat(${E});\nreturn w == null ? '#8b95a1' : w > 1000 ? '#ff4d45' : w > 10 ? '#2fd04a' : '#c5ced9';`) } });
}
export function auto({ nome, batteria, autonomia, carica }, tap) {
  const B = q(batteria), C = q(carica), A = q(autonomia);
  return card({ ph: PH1, l: js(`return \`<div class="nm">\${esc(${q(nome || 'Auto')})}</div><div class="big">\${it(num(${B}))}<small>%</small></div><div class="l"><u></u>\${variables.k[0]}</div>\`;`), r: js(`const a = num(${A});\nreturn a == null ? '' : \`<div class="big">\${it(a)}<small> \${esc(states[${A}]?.attributes?.unit_of_measurement ?? 'km')}</small></div><div class="l">autonomia</div>\`;`), bar: '<div class="fi"></div>' }, PHOTO + `
#container { align-content: space-between !important; } #ph .a { background-size: 100% 100%; } #ph .s { background: linear-gradient(180deg, #050b14d9, transparent 36%, transparent 74%, #050b14d9); }
.big { font-size: clamp(28px, 9cqw, 44px); font-weight: 750; line-height: 1; } .big small { font-size: .5em; font-weight: 600; } .l { font-size: 13.5px; margin-top: 3px; } .l u { display: inline-block; width: 9px; height: 9px; margin-right: 6px; border-radius: 50%; background: var(--k); box-shadow: 0 0 10px 2px var(--k); }
#bar { height: 12px; border-radius: 9px; background: #000000a6; box-shadow: 0 0 0 1px #ffffff40; } .fi { height: 100%; width: var(--p); border-radius: 9px; background-color: var(--c); background-image: var(--st); background-size: 28px 28px; box-shadow: 0 0 14px var(--c); animation: chg 1s linear infinite; transition: width 1.5s; }
@keyframes chg { to { background-position: 28px 0; } }`, { entity: batteria, variabili: { k: js(`const s = String(states[${C}]?.state ?? '').toLowerCase();\nreturn ['on', 'charging', 'in carica'].includes(s) ? ['In carica', '#2fd04a', 1] : s === '' || s === 'unavailable' || s === 'unknown' ? ['Batteria', '#c5ced9', 0] : ['Non in carica', '#c5ced9', 0];`) },
    aree: '"l r" "bar bar"', cols: '1fr 1fr', tap: tap || INFO, fstile: { l: SX, r: { 'text-align': 'right' } },
    stile: { ...foto('auto', null, 0), 'aspect-ratio': '1.5', padding: '14px 16px', '--k': uno('variables.k[1]'), '--p': uno(`Math.max(3, Math.min(100, num(${B}) ?? 0)) + '%'`), '--c': js(`const s = num(${B});\nreturn s == null ? '#8b95a1' : s < 20 ? '#ff4d45' : s < 40 ? '#ff9a1f' : '#2fd04a';`),
      '--st': uno("variables.k[2] ? 'linear-gradient(45deg, #ffffff55 25%, transparent 25% 50%, #ffffff55 50% 75%, transparent 75%)' : 'none'") } });
}
export function anelli(nome, f, voci, tap) {
  const s = {}; voci.forEach(([, e], i) => { s[`--r${i}`] = uno(`Math.max(0, Math.min(100, num(${q(e)}) ?? 0))`); s[`--k${i}`] = js(`const v = num(${q(e)});\nreturn v == null ? '#8b95a1' : v >= 90 ? '#ff4d45' : v >= 75 ? '#ff9a1f' : '#2fd04a';`); });
  return card({ ph: PH1, h: js(`return \`<div class="rn">\${esc(${q(nome)})}</div>\`;`), r: voci.map((_, i) => `<svg viewBox="0 0 44 44" style="--v:var(--r${i});--k:var(--k${i})"><circle class="bg" cx="22" cy="22" r="18"/><circle class="fg" pathLength="100" cx="22" cy="22" r="18"/></svg>`).join(''),
    b: js(`return ${q(voci)}.map(([n, i]) => \`<div><b>\${it(num(i))}%</b><br>\${esc(n)}</div>\`).join('');`) }, INT + `
#ph .s { background: linear-gradient(90deg, #07101ccc 25%, #07101c73); } #r, #b { display: grid !important; grid-template-columns: repeat(${voci.length}, 1fr); justify-items: center; }
#r svg { width: min(62px, 88%); transform: rotate(-90deg); } .bg, .fg { fill: #07101c99; stroke-width: 5; stroke: #ffffff33; } .fg { fill: none; stroke: var(--k); stroke-linecap: round; stroke-dasharray: var(--v) 100; transition: stroke-dasharray 1.3s, stroke .8s; }
#b { font-size: 12px; line-height: 1.3; } #b b { font-size: 15px; } .rn { font-size: 17px; font-weight: 650; }`, { entity: voci[0][1], aree: '"h" "r" "b"', tap: tap || INFO, griglia: { 'row-gap': '7px' }, fstile: { h: SX }, stile: { ...foto(f, null, 0), padding: '14px 14px 12px', ...s } });
}
/** Testata di una stanza o di una pagina, con foto. */
export function copertina(nome, f, sotto = "''", vai, entity) {
  return card({ ph: PH1, b: js(`return \`<div class="v">\${esc(${q(nome)})}</div><div class="l">\${${sotto}}</div>\`;`) }, INT + '.v { font-size: 27px; } .l { font-size: 14px; }', { entity, col: 'full', tap: vai, fstile: { b: SX }, stile: { ...foto(f, null, 150), padding: '16px 20px' } });
}
export function azione(nome, icona, colore, testo, tap, col = 6) {
  return card({ i: `<ha-icon icon="${icona}"></ha-icon>`, b: js(`return \`<div class="nm">\${esc(${q(nome)})}</div><div class="l">${testo}</div>\`;`) }, `
#i { width: 40px; height: 40px; border-radius: 50%; display: grid !important; place-items: center; background: color-mix(in srgb, var(--c) 22%, transparent); color: var(--c); } .nm { font-size: 14px; font-weight: 600; } .l { font-size: 12px; color: var(--secondary-text-color); }`, { aree: '"i b"', cols: '40px minmax(0,1fr)', col, tap, griglia: { 'column-gap': '12px', 'align-items': 'center' }, fstile: { b: SX }, stile: { '--c': colore } });
}

// ------------------------------------------------------------ energia: scena con i flussi animati (coordinate su 1504 x 1046)
/** r = ruoli: fv (elenco di 1-3 sensori), casa, rete, rete_ceduta, batt_soc, batt_w, batt_carica, batt_scarica; inverti_rete, inverti_batt. */
export function espressioni(r) {
  const w = e => `(wat(${q(e)}) ?? 0)`, sr = r.inverti_rete ? '-' : '', sb = r.inverti_batt ? '-' : '';
  const FV = r.fv?.length ? `(${r.fv.map(w).join(' + ')})` : '0';
  const RI = r.rete ? `Math.max(0, ${sr}${w(r.rete)})` : '0', EX = r.rete_ceduta ? `Math.max(0, ${w(r.rete_ceduta)})` : r.rete ? `Math.max(0, -(${sr}${w(r.rete)}))` : '0';
  const CA = r.batt_carica ? `Math.abs(${w(r.batt_carica)})` : r.batt_w ? `Math.max(0, ${sb}${w(r.batt_w)})` : '0', SC = r.batt_scarica ? `Math.abs(${w(r.batt_scarica)})` : r.batt_w ? `Math.max(0, -(${sb}${w(r.batt_w)}))` : '0';
  return { FV, RI, EX, CA, SC, HO: r.casa ? w(r.casa) : `Math.max(0, ${FV} + ${RI} - ${EX} + ${SC} - ${CA})` };
}
export function energia(r, nomi, tap) {
  const { FV, RI, EX, CA, SC, HO } = espressioni(r), n = r.fv?.length || 0, batt = !!(r.batt_soc || r.batt_w || r.batt_carica || r.batt_scarica), rete = !!(r.rete || r.rete_ceduta);
  const X = [[], [537], [340, 760], [190, 537, 880]][n], T = [[], [660], [634, 690], [616, 660, 704]][n];
  const cavi = X.map((x, i) => { const t = T[i], v = t > x ? 1 : -1, y = n === 3 && i === 1 ? 334 : 358; return [`fv${i}`, `M${x} 296 V${y - 22} Q${x} ${y} ${x + 22 * v} ${y} H${t - 22 * v} Q${t} ${y} ${t} 384`]; });
  if (rete) cavi.push(['gr', 'M282 486 C 372 566, 440 560, 548 552']);
  cavi.push(['ho', 'M774 552 C 860 540, 900 622, 1016 604']);
  if (batt) cavi.push(['ba', 'M660 690 V792']);
  const vel = e => js(`const w = ${e};\nreturn w > 5000 ? '.5s' : w > 2000 ? '.8s' : w > 700 ? '1.3s' : '2.3s';`), vivo = e => js(`return ${e} > 30 ? 1 : 0;`), S = q(r.batt_soc), suf = batt ? '_batt' : '';
  const at = (l, t) => ({ position: 'absolute', left: l, top: t, transform: 'translate(-50%, -50%)', 'z-index': 3 });
  const campi = {
    scene: `<div class="world"><i class="im"></i><i class="im n"></i><i class="orb"></i><i class="stars"></i>${X.map((x, i) => `<i class="cp${i} cop" style="left:${((x - 170) / 15.04).toFixed(2)}%"></i>`).join('')}<i class="win"></i><svg viewBox="0 0 1504 1046" preserveAspectRatio="none">${cavi.map(([k, d]) => `<g class="${k}"><path class="t" d="${d}"/><path class="g" d="${d}"/><path class="c" d="${d}"/><path class="p" d="${d}"/></g>`).join('')}</svg></div><i class="shade"></i>`,
    ho: js(`return \`<div class="bx" style="--k:#37a6ff"><div class="cp">Consumo casa</div><div class="vl">\${pw(${HO})}</div></div>\`;`),
    hu: js(`const d = ${FV} - ${HO}, ri = ${RI};\nreturn \`<div class="bx" style="--k:\${ri > 30 ? '#ff9a1f' : '#12d6a4'}"><div class="nmx">\${ri > 30 ? 'Prelievo da rete' : 'Autonomo'}</div><div class="sb">\${d >= 0 ? 'avanzo ' + pw(d) : 'mancano ' + pw(-d)}</div></div>\`;`) };
  const fst = { ho: at('84.5%', '70%'), hu: at('85%', '27%') };
  X.forEach((x, i) => { const p = `${(x / 15.04).toFixed(1)}%`, E = q(r.fv[i]); if (n > 1) { campi[`n${i}`] = js(`return \`<div class="nt">\${esc(${q(nomi?.[i] || `Impianto ${i + 1}`)})}</div>\`;`); fst[`n${i}`] = at(p, '4.6%'); campi[`w${i}`] = js(`return \`<div class="bx vs" style="--k:#ffbe1a">\${pw(wat(${E}))}</div>\`;`); fst[`w${i}`] = { ...at(p, '24.8%'), transform: 'translate(-50%, 0)' }; } });
  if (n) { campi.pv = js(`return \`<div class="bx" style="--k:#ffbe1a"><div class="cp">Fotovoltaico</div><div class="vl">\${pw(${FV})}</div></div>\`;`); fst.pv = at('85%', '12%'); }
  if (rete) { campi.gr = js(`const i = ${RI}, e = ${EX};\nreturn \`<div class="bx" style="--k:\${e > 30 ? '#12d6a4' : '#ff4d45'}"><div class="cp">\${e > 30 ? 'Immessi in rete' : 'Presi dalla rete'}</div><div class="vl">\${e > 30 ? pw(e) : i < 1 ? 'Zero' : pw(i)}</div></div>\`;`); fst.gr = at('14%', '82%'); }
  if (batt) { campi.ba = js(`const c = ${CA}, d = ${SC}, s = num(${S});\nreturn \`<div class="bx" style="--k:var(--soc-c)"><div class="cp">\${c > 30 ? '▲ carica ' + pw(c) : d > 30 ? '▼ scarica ' + pw(d) : 'Batteria a riposo'}</div>\${s == null ? '' : \`<div class="vl">\${it(s)}%</div><div class="bar"><i></i></div>\`}</div>\`;`); fst.ba = at('69.5%', '87%'); }
  const notte = "states['sun.sun']?.state === 'below_horizon'";
  const css = `
#scene, .world, .im, .world svg, .shade { position: absolute !important; inset: 0; width: 100%; height: 100%; } #scene { overflow: hidden !important; border-radius: inherit; }
.im { background: ${url('energia_giorno' + suf)} center / 100% 100%; } .im.n { background-image: ${url('energia_notte' + suf)}; opacity: var(--nt); transition: opacity 3s; }
.shade { background: linear-gradient(180deg, #06101f4d, transparent 30%, transparent 66%, #06101f66); }
.cop { position: absolute; top: 7.4%; width: 22.6%; aspect-ratio: 1.8; background: url('${IMG}coppia_pannelli.webp') center / 100% 100%; filter: brightness(calc(1 - .35 * var(--nt))) drop-shadow(0 4px 6px #0004); }
.cop::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 42%, #fff6c8dd 50%, transparent 58%) no-repeat 0 0 / 60% 100%; -webkit-mask: url('${IMG}coppia_pannelli.webp') center / 100% 100%; mask: url('${IMG}coppia_pannelli.webp') center / 100% 100%; animation: glint 4.2s ease-in-out infinite; }
${X.map((_, i) => `.cp${i}::after { opacity: var(--f${i}); animation-delay: -${i * .5}s; } .fv${i} { --k: #ffbe1a; --o: var(--f${i}); } .fv${i} .p { animation-duration: var(--v${i}); }`).join('\n')}
.orb { position: absolute; left: 26.4%; top: 45.4%; width: 26%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; mix-blend-mode: screen; background: radial-gradient(circle, var(--orb), transparent 66%); animation: breath 5s ease-in-out infinite; }
.win { position: absolute; left: 62%; top: 44%; width: 38%; height: 36%; mix-blend-mode: screen; background: radial-gradient(closest-side, #ffb84d80, transparent); opacity: var(--nt); animation: soft 5s ease-in-out infinite; }
.stars { position: absolute; left: 0; top: 0; opacity: var(--nt); } .stars::after { content: ''; position: absolute; width: 2px; height: 2px; border-radius: 50%; animation: soft 2.8s ease-in-out infinite; box-shadow: 70cqw 7cqw #fff, 76cqw 21cqw #cfe0ff, 93cqw 24cqw #fff, 62cqw 25cqw #fff, 31cqw 24cqw #cfe0ff, 6cqw 26cqw #fff; }
.t, .g, .c, .p { fill: none; stroke-linecap: round; } .t { stroke: #0a1420; stroke-opacity: .72; stroke-width: 15; } .g { stroke: var(--k); stroke-opacity: .34; stroke-width: 27; animation: glow 2.4s ease-in-out infinite; }
.c { stroke: var(--k); stroke-width: 8; } .p { stroke: #fff; stroke-width: 9; stroke-dasharray: 1 47; animation: run 1.3s linear infinite; } .g, .c, .p { opacity: var(--o); transition: opacity .8s; }
.gr { --k: var(--gr-c); --o: var(--gr-on); } .ho { --k: #37a6ff; --o: var(--ho-on); } .ba { --k: var(--ba-c); --o: var(--ba-on); }
.gr .p { animation-duration: var(--gr-s); animation-direction: var(--gr-d); } .ho .p { animation-duration: var(--ho-s); } .ba .p { animation-duration: var(--ba-s); animation-direction: var(--ba-d); }
.bx { display: inline-block; padding: clamp(3px, .8cqw, 9px) clamp(6px, 1.3cqw, 15px); border-radius: clamp(8px, 1.6cqw, 16px); color: #fff; text-align: center; white-space: nowrap; line-height: 1.2; background: #07121ee0; border: 1px solid #b7dbf647; border-top: 2px solid var(--k); box-shadow: 0 4px 16px #00000059; }
.cp { font-size: clamp(9.5px, 1.6cqw, 15px); color: #d5e2ef; } .vl { font-size: clamp(14px, 3.1cqw, 29px); font-weight: 700; } .sb { font-size: clamp(9.5px, 1.5cqw, 14px); color: #e6eef7; } .nmx { font-size: clamp(10px, 1.7cqw, 16px); font-weight: 650; }
.bar { height: clamp(4px, .7cqw, 7px); margin-top: 4px; border-radius: 9px; background: #ffffff2e; overflow: hidden; } .bar i { display: block; height: 100%; width: var(--soc); background: var(--soc-c); transition: width 1.5s; }
.nt { font-size: clamp(11.5px, 1.8cqw, 18px); font-weight: 700; line-height: 1; color: #fff; white-space: nowrap; text-shadow: 0 0 4px #06101f, 0 1px 3px #06101f, 0 0 9px #06101f; } .bx.vs { padding: clamp(1px, .4cqw, 5px) clamp(5px, 1.1cqw, 13px); border-radius: 99px; font-size: clamp(9.5px, 1.5cqw, 14px); font-weight: 600; }
@container (max-width: 560px) { .t { stroke-width: 24; } .g { stroke-width: 42; stroke-opacity: .5; } .c { stroke-width: 14; } .p { stroke-width: 17; } }
@keyframes run { to { stroke-dashoffset: -48; } } @keyframes glow { 50% { stroke-opacity: .6; } } @keyframes glint { 0%, 35% { background-position: -160% 0; } 100% { background-position: 260% 0; } } @keyframes breath { 50% { transform: scale(1.18); } } @keyframes soft { 50% { opacity: .35; } }`;
  const stile = { 'aspect-ratio': '1504 / 1046', padding: '0', border: 'none', background: '#12233c', '--nt': uno(`${notte} ? 1 : 0`), '--orb': uno(`${notte} ? '#cfe0ff66' : '#ffd97ab3'`), '--ho-on': vivo(HO), '--ho-s': vel(HO) };
  X.forEach((_, i) => { const w = `(wat(${q(r.fv[i])}) ?? 0)`; stile[`--f${i}`] = vivo(w); stile[`--v${i}`] = vel(w); });
  if (rete) Object.assign(stile, { '--gr-on': vivo(`Math.max(${RI}, ${EX})`), '--gr-s': vel(`Math.max(${RI}, ${EX})`), '--gr-c': js(`return ${EX} > 30 ? '#12d6a4' : '#ff4d45';`), '--gr-d': js(`return ${EX} > 30 ? 'reverse' : 'normal';`) });
  if (batt) Object.assign(stile, { '--ba-on': vivo(`Math.max(${CA}, ${SC})`), '--ba-s': vel(`Math.max(${CA}, ${SC})`), '--ba-d': js(`return ${CA} >= ${SC} ? 'normal' : 'reverse';`), '--ba-c': js(`return ${CA} >= ${SC} ? '#12d6a4' : '#ff9a1f';`), '--soc': uno(`Math.max(4, Math.min(100, num(${S}) ?? 0)) + '%'`), '--soc-c': js(`const s = num(${S});\nreturn s == null ? '#8b95a1' : s < 20 ? '#ff4d45' : s < 40 ? '#ff9a1f' : '#12d6a4';`) });
  return card(campi, css, { entity: r.fv?.[0] || r.casa || r.rete, col: 'full', tap: tap || INFO, hold: INFO, fstile: fst, stile });
}