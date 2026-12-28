/*
 * Plancia Energia Card: fotovoltaico, rete, batteria e consumi in una sola scheda animata.
 * Schede: Riepilogo, Panoramica, Livelli (solo con una batteria), Notifiche. Nessuna dipendenza esterna.
 *
 * La configurazione la scrive l'installatore. Esempio minimo:
 *   type: custom:plancia-energia-card
 *   fv: [{ nome: Fotovoltaico, id: sensor.fotovoltaico_potenza }]     da uno a tre impianti
 *   casa: sensor.consumo_casa          se manca lo calcolo dagli altri
 *   rete: sensor.rete_potenza          positivo quando prelevi (altrimenti inverti_rete: true)
 *   batt_soc: sensor.accumulo_carica   in percentuale
 *   batt_w: sensor.accumulo_potenza    positivo quando carica (altrimenti inverti_batt: true)
 * Facoltativi: rete_ceduta, batt_carica, batt_scarica, fv_oggi, casa_oggi, rete_oggi, consumi [{ nome, id }],
 *   soc_minimo (20), soc_pieno (99), altezza (altrimenti si adatta da sola), effetti (pieni, leggeri, spenti).
 */
(() => {
  const COL = { fv: '#f2b33d', bat: '#3d86d6', car: '#5fb4ee', rete: '#b48cf2', ok: '#5fc46a' };
  const W_MIN = 5;   // sotto questa potenza il ramo e' considerato fermo
  const SCHEDE = [['riepilogo', 'Riepilogo', 'mdi:gauge'], ['panoramica', 'Panoramica', 'mdi:sitemap'], ['livelli', 'Livelli', 'mdi:battery-high'], ['notifiche', 'Notifiche', 'mdi:bell-outline']];
  const BASE = { fv: [], consumi: [], soc_minimo: 20, soc_pieno: 99, effetti: 'pieni' };
  const POT = { W: 1, kW: 1000, MW: 1e6 }, ENE = { Wh: 0.001, kWh: 1, MWh: 1000 };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmtCache = {};
  const fmt = (v, d = 0) => {
    if (v == null || !Number.isFinite(v)) return '–';
    const f = (fmtCache[d] ||= new Intl.NumberFormat('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }));
    const s = f.format(v);
    return /^-[0,.]+$/.test(s) ? s.slice(1) : s;
  };
  const somma = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((p, c) => p + c, 0) : null; };
  const punto = (p, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; return [a * p[0] + b * p[2] + c * p[4] + e * p[6], a * p[1] + b * p[3] + c * p[5] + e * p[7]]; };
  // punti equidistanti lungo la curva, cosi' le particelle non si diradano nei tratti lunghi
  const passi = (p, n = 60) => {
    const q = Array.from({ length: 241 }, (_, i) => punto(p, i / 240)), l = [0];
    for (let i = 1; i < q.length; i++) l.push(l[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const tot = l[240], r = [];
    for (let k = 0, i = 0; k <= n; k++) { while (i < 240 && l[i] < (tot * k) / n) i++; r.push(q[i]); }
    return { r, tot };
  };

  // Geometria del quadrante (gradi SVG, senso orario)
  const CX = 280, CY = 272, R = 250, RI = 206, A0 = 120, SWEEP = 300;
  const pt = (r, g) => [CX + r * Math.cos((g * Math.PI) / 180), CY + r * Math.sin((g * Math.PI) / 180)];
  const arco = (r, a, b) => {
    const [x0, y0] = pt(r, a), [x1, y1] = pt(r, b);
    return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${x1} ${y1}`;
  };

  const CSS = `
:host{display:block}
*{box-sizing:border-box}
ha-card{background:#000;border:0;border-radius:0;box-shadow:none;overflow:hidden;color:#e9eef3}
.app{--fv:${COL.fv};--bat:${COL.bat};--car:${COL.car};--rete:${COL.rete};--ok:${COL.ok};--avv:#f5c04a;--gra:#f0605a;
  --ink:#eef3f7;--ink2:#93a0ad;--ink3:#7a8794;--line:#17212a;--stato:var(--bat);
  position:relative;height:var(--h);min-height:520px;container-type:size;display:grid;grid-template-rows:44px minmax(0,1fr) 62px;
  font-family:"Segoe UI Variable Display","Segoe UI",Roboto,system-ui,sans-serif;font-size:15px;line-height:1.3;
  background:#000;overflow:hidden;font-variant-numeric:tabular-nums;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
button:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--car);outline-offset:3px;border-radius:6px}
[data-more]{cursor:pointer}
ha-icon{--mdc-icon-size:1em;display:inline-flex;width:1em;height:1em}
.sky{position:absolute;inset:0;pointer-events:none;opacity:var(--sole,0);transition:opacity 2s;
  background:radial-gradient(60% 75% at 0% 0%,rgba(242,179,61,.24),transparent 70%)}
header{position:relative;z-index:3;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 14px}
header .l{display:flex;align-items:center;gap:14px;color:var(--ink2)}
header ha-icon{font-size:22px}
header .hit{min-width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center}
.dot{width:10px;height:10px;border-radius:50%;background:var(--sem,var(--ok));box-shadow:0 0 10px var(--sem,var(--ok))}
.clock{font-size:20px}
.bell{justify-self:end;position:relative;color:var(--ink2)}
.badge{position:absolute;top:2px;right:0;min-width:17px;height:17px;border-radius:9px;background:var(--gra);color:#000;font-size:11px;font-weight:700;line-height:17px;text-align:center;padding:0 4px}
.badge[hidden],header .hit[hidden]{display:none}
main{position:relative;z-index:1;min-height:0}
.view{position:absolute;inset:0;overflow:hidden auto;opacity:0;visibility:hidden;transform:translateX(var(--dx,24px));transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1),visibility 0s .3s;scrollbar-width:none}
.view.on{opacity:1;visibility:visible;transform:none;transition:opacity .4s,transform .5s cubic-bezier(.2,.8,.2,1)}
canvas{position:absolute;left:0;top:0;pointer-events:none;z-index:2}
nav{position:relative;z-index:3;display:flex;justify-content:center;background:#04080b;border-top:1px solid var(--line)}
nav button{width:126px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--ink3);font-size:12.5px;transition:color .3s}
nav button ha-icon{font-size:23px;transition:transform .4s cubic-bezier(.3,1.7,.5,1)}
nav button.on{color:#62a5ea}
nav button.on ha-icon{transform:translateY(-1px) scale(1.12);filter:drop-shadow(0 0 7px rgba(61,134,214,.85))}
nav .ind{position:absolute;top:-1px;left:calc(50% - 252px);width:126px;height:2px;background:var(--bat);box-shadow:0 0 14px 1px var(--bat);transition:transform .45s cubic-bezier(.3,1.3,.5,1)}
.u{color:var(--ink3);font-size:.55em;margin-left:.22em}

/* RIEPILOGO */
.brief{display:grid;grid-template-columns:minmax(200px,26cqw) minmax(0,1fr) minmax(200px,26cqw);gap:0 2cqw;padding:6px 14px 16px}
.col{display:flex;flex-direction:column;justify-content:space-between;min-height:0;z-index:1}
.col.r .h{justify-content:flex-end}
.h{display:flex;align-items:center;gap:9px;color:var(--ink2);letter-spacing:.03em;text-transform:uppercase;font-size:15px}
.h ha-icon{font-size:21px;color:var(--c)}
.big{font-size:clamp(34px,6.4cqh,56px);font-weight:200;line-height:1.12;color:var(--ink)}
.big .u{font-size:.42em}
.r .big{text-align:right}
.sub{color:var(--ink2)} .sub b,.pill b{color:var(--ink);font-weight:600}
.bars{position:relative;display:flex;align-items:flex-end;gap:2px;height:clamp(50px,9.5cqh,90px);margin-top:12px;border-bottom:1px solid #25313b}
.bars i{flex:1;height:100%;display:flex;align-items:flex-end}
.bars i::before{content:"";width:100%;height:max(1px,calc(var(--v)*100%));background:var(--c);opacity:.55;border-radius:3px 3px 0 0;transform:scaleY(0);transform-origin:bottom}
.view.on .bars i::before{transform:none;transition:transform .7s cubic-bezier(.2,.9,.3,1.15) calc(var(--i)*22ms),height .6s}
.bars i.now::before{opacity:1;box-shadow:0 0 12px var(--c)}
.bars i:hover::before{opacity:1}
.ax{display:flex;justify-content:space-between;color:var(--ink3);font-size:11px;margin-top:3px}
.rows{display:grid}
.row{position:relative;display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:6px 0;color:var(--ink2);border-bottom:1px solid var(--line)}
.row b{color:var(--ink);font-weight:600;white-space:nowrap}
.row b .u{font-size:.86em;font-weight:400}
.row .f{position:absolute;left:0;bottom:-1px;height:2px;width:100%;background:var(--c);transform:scaleX(var(--v,0));transform-origin:left;transition:transform 1s;box-shadow:0 0 8px var(--c)}
.gw{container-type:size;display:grid;place-items:center;min-height:0}
.gauge{position:relative;width:min(100cqw,calc(100cqh*560/530));aspect-ratio:560/530;container-type:size}
.gauge svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.gauge path{fill:none;stroke-linecap:round}
.trk{stroke:#16212a}
.arc{transition:stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1)}
.tick{stroke:#24313c;stroke-width:1.6;transition:stroke .5s calc(var(--i)*18ms)}
.tick.on{stroke:#5b9de0}
.aura{position:absolute;inset:17% 18% 19%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--stato) 30%,transparent),transparent);animation:respiro 5s ease-in-out infinite;transition:background 1s}
@keyframes respiro{50%{transform:scale(1.13);opacity:.5}}
.tip0{transform-box:fill-box;transform-origin:center;animation:polso 2.4s ease-out infinite}
@keyframes polso{0%{transform:scale(1);opacity:.7}100%{transform:scale(3);opacity:0}}
.mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding-top:27.5cqh;text-align:center;font-size:2.9cqw;color:var(--ink2)}
.st{color:color-mix(in srgb,var(--stato) 80%,#fff);letter-spacing:.09em;text-transform:uppercase;font-size:2.9cqw}
.soc{font-size:17.5cqw;font-weight:200;line-height:1.06;color:#fff;text-shadow:0 0 5cqw color-mix(in srgb,var(--stato) 55%,transparent)}
.soc .u{font-size:.42em}
.mid .v b{color:var(--ink);font-weight:400}
.pw{font-size:4cqw;color:#fff;margin:1.2cqw 0 2cqw}
.pill{border:1px solid #1d2a35;background:rgba(10,17,23,.75);border-radius:99px;padding:1cqw 2.3cqw;font-size:2.4cqw}
.last{margin-top:1.8cqw;font-size:2.25cqw;display:flex;align-items:center;gap:.6em}
.last ha-icon{color:var(--ok)} .last b{color:var(--ink);font-weight:600}
.gi{position:absolute;top:51.3%;transform:translate(-50%,-50%);font-size:4.6cqw;color:var(--c);opacity:.4;transition:opacity 1s,filter 1s}
.gi.on{opacity:1;filter:drop-shadow(0 0 1.4cqw var(--c))}
.gi.sun.on ha-icon{animation:gira 16s linear infinite}
@keyframes gira{to{transform:rotate(360deg)}}
.lab{position:absolute;top:97%;transform:translate(-50%,-50%);color:var(--ink3);font-size:3cqw}

/* PANORAMICA */
.overview{padding:8px 20px 14px}
.node{position:relative;align-self:center;width:100%;border:1px solid color-mix(in srgb,var(--c) 30%,#121b23);background:linear-gradient(160deg,color-mix(in srgb,var(--c) 9%,#070c10),#05090c 65%);border-radius:14px;padding:11px 15px;transition:border-color .8s,box-shadow .8s;text-align:left}
.node.on{border-color:color-mix(in srgb,var(--c) 65%,#121b23);box-shadow:0 0 26px -8px var(--c)}
.node .t{display:flex;align-items:center;gap:8px;color:var(--ink2);font-size:14px}
.node .t ha-icon{color:var(--c);font-size:20px;flex:none}
.node .p{font-size:clamp(22px,4cqh,32px);font-weight:300;line-height:1.2}
.node .d{color:var(--ink2);font-size:13px;display:flex;flex-wrap:wrap;gap:0 14px}
.node .d b{color:var(--ink);font-weight:600}
.bank{grid-column:1/-1;--c:var(--bat);display:grid;grid-template-columns:minmax(150px,.8fr) 3fr;gap:18px;align-items:center}
.bus{position:absolute;top:-15px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;height:28px;padding:0 13px 0 9px;border-radius:14px;white-space:nowrap;font-size:13.5px;color:var(--ink);background:#0b1b2c;border:1px solid var(--bat);box-shadow:0 0 18px -3px var(--bat)}
.bus ha-icon{font-size:18px;color:#7cc0ff}

/* LIVELLI */
.livelli{display:flex;flex-direction:column;padding:6px 14px 8px}
.tk{display:flex;flex-direction:column;align-items:center;min-height:0;min-width:0}
.tk .nm{margin-bottom:8px}
.tank{position:relative;flex:1 1 0;min-height:110px;width:min(122px,80%);border-radius:14px;background:linear-gradient(90deg,#0b1319,#101b24 45%,#0a1218);border:1px solid #1d2a35;overflow:hidden;box-shadow:0 0 34px -12px var(--lc);transition:box-shadow .4s,transform .3s}
.tank:hover{transform:translateY(-2px);box-shadow:0 0 44px -6px var(--lc)}
.liq{position:absolute;inset:0;transform:translateY(calc(100% - var(--v,0)*100%));transition:transform 1.8s cubic-bezier(.2,.85,.25,1)}
.liq .body{position:absolute;inset:0;background:linear-gradient(180deg,var(--lc),color-mix(in srgb,var(--lc) 55%,#04101c))}
.liq svg{position:absolute;left:0;bottom:calc(100% - 1px);width:200%;height:10px;fill:var(--lc);animation:onda 5s linear infinite}
.liq svg.b{opacity:.4;height:15px;animation:onda 8s linear infinite reverse}
@keyframes onda{to{transform:translateX(-50%)}}
.tank .gl{position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,.12),transparent 24%,transparent 80%,rgba(255,255,255,.05))}
.tank .pc{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:30px;font-weight:300;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.65)}
.tank .pc .u{color:#fff}
.bub{position:absolute;bottom:-8px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.5);opacity:0}
.tk.car .bub{animation:sali 3.4s ease-in infinite}
.tk.sca .bub{animation:scendi 4.4s linear infinite}
@keyframes sali{0%{transform:translateY(0);opacity:0}15%{opacity:.8}100%{transform:translateY(-240px) scale(1.5);opacity:0}}
@keyframes scendi{0%{transform:translateY(-190px);opacity:0}25%{opacity:.35}100%{transform:translateY(0) scale(.5);opacity:0}}
.tk .rows{width:100%;margin-top:8px;font-size:14px}
.tk .row{padding:clamp(2px,.62cqh,6px) 0}
.tk .stt{margin:8px 0 2px;color:var(--ink2);display:flex;align-items:center;gap:7px;font-size:14px}
.tk .stt::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--sc,#4b5762)}
.tk.car{--sc:var(--ok)} .tk.sca{--sc:var(--bat)} .tk.off{--sc:var(--gra)} .tk.off .tank{opacity:.45}

/* NOTIFICHE */
.notifiche{padding:12px 20px}
.nn{max-width:920px;margin:0 auto}
.nn h3{font-weight:400;color:var(--ink2);font-size:15px;margin:22px 0 8px}
.hero{display:flex;align-items:center;gap:18px;padding:8px 0 4px}
.hero ha-icon{font-size:46px;color:var(--sem);filter:drop-shadow(0 0 14px var(--sem))}
.hero div{font-size:26px;font-weight:300}
.hero small{display:block;font-size:14px;color:var(--ink2);font-weight:400}
.al{display:flex;gap:14px;align-items:center;width:100%;text-align:left;padding:12px 4px;border-bottom:1px solid var(--line)}
.entra .al{animation:entra .5s both calc(var(--i,0)*50ms)}
@keyframes entra{from{opacity:0;transform:translateY(10px)}}
.al ha-icon{font-size:24px;color:var(--lv);flex:none}
.al .x{flex:1;min-width:0} .al .x small{display:block;color:var(--ink2);font-size:13px;overflow-wrap:anywhere}
.al .lv{color:var(--ink2);font-size:13px;white-space:nowrap}
.grave{--lv:var(--gra)} .avviso{--lv:var(--avv)} .info{--lv:var(--rete)} .okk{--lv:var(--ok)}
.net{position:relative;z-index:1;min-height:100%;display:grid}
.tip{position:absolute;z-index:8;pointer-events:none;background:#101a22;border:1px solid #2a3a47;border-radius:8px;padding:5px 10px;font-size:13px;white-space:nowrap;opacity:0;transition:opacity .15s;transform:translate(-50%,-100%)}
.tip.on{opacity:1}
@container (max-width:760px){
  .brief{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:max-content;gap:20px 22px}
  .col{display:contents}
  .gw{grid-column:1/-1;order:-1;height:92cqw;max-height:440px}
  .oggi{grid-column:1/-1;order:3}.blk.rete{grid-column:1/-1;order:2}
  .r .big{text-align:left}.col.r .h{justify-content:flex-start}
  .overview{padding:8px 10px}
  .node{padding:9px 9px;align-self:stretch}.node .t{font-size:12.5px;gap:5px}.node .t ha-icon{font-size:16px}.node .d{font-size:11.5px}.node .p{font-size:20px}
}
nav .ind{left:calc(50% - 63px*var(--nt))}
.brief .col.solo{justify-content:center}
.net{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:34px 11cqw}
.net.due{grid-template-columns:minmax(0,1fr) minmax(0,1.1fr)}
.pila{display:flex;flex-direction:column;justify-content:space-evenly;gap:12px;min-width:0}
.hub{--c:var(--car);padding:18px 18px}.hub .p{font-size:clamp(28px,5.4cqh,42px)}
.bank{grid-template-columns:minmax(150px,.7fr) 3fr}
.bank .g{display:block;height:18px;border-radius:6px;background:#0f1820;overflow:hidden}
.bank .g i{display:block;height:100%;width:100%;border-radius:6px;background:linear-gradient(90deg,#24609f,var(--bat));transform:translateX(calc(var(--v,0)*100% - 100%));transition:transform 1.4s cubic-bezier(.2,.8,.2,1)}
.liv{flex:1;min-height:0;display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr);gap:clamp(22px,6cqw,70px);max-width:820px;width:100%;margin:0 auto;padding:18px 8px 14px}
.liv .tk{height:100%}.liv .tank{width:100%}.liv .tank .pc{font-size:44px;bottom:18px}
.liv .dati{display:flex;flex-direction:column;justify-content:space-evenly;gap:18px;min-width:0}
.liv .bars{--c:var(--bat);height:clamp(80px,20cqh,150px)}
@container (max-width:760px){
  nav button{width:calc(100%/var(--nt))} nav .ind{left:0;width:calc(100%/var(--nt))}
  .net,.net.due{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:1fr auto;gap:34px 6cqw}.net.due{grid-template-columns:repeat(2,minmax(0,1fr))}
  .node .t{flex-wrap:wrap}.hub{padding:12px 9px}.hub .p{font-size:25px}
  .bank{grid-template-columns:1fr;gap:10px}
  .brief .big{font-size:42px}.brief .bars{height:76px}.brief .col.solo{display:contents}
  .liv{display:block}.liv .tk{height:auto}.liv .tank{flex:none;height:300px;width:170px}.liv .dati{margin-top:18px}
}
@container (min-width:561px) and (max-width:760px){
  .brief{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-areas:'g g g' 'f c r' 'f c o';gap:10px 26px}
  .gw{grid-area:g;grid-column:1/-1;height:400px}#b-fv{grid-area:f}#b-car{grid-area:c}.blk.rete{grid-area:r;order:0}.oggi{grid-area:o;order:0}
}
@container (max-width:420px){header .l{gap:7px;font-size:13px}header .hit{min-width:32px}.clock{font-size:18px}}
.leggeri .aura,.leggeri .bub,.leggeri .liq svg.b{animation:none!important}
.spenti *,.spenti *::before{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){*,*::before{animation:none!important;transition:none!important}}
`;
  const ONDA = 'M0 10V5Q12.5 0 25 5T50 5T75 5T100 5T125 5T150 5T175 5T200 5V10Z';

  class PlanciaEnergiaCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._num = new Map(); this._flussi = []; this._eventi = null; this._ore = null;
    }
    static getStubConfig() { return { fv: [], casa: '' }; }
    getCardSize() { return 12; }
    getGridOptions() { return { columns: 'full', min_columns: 12 }; }

    setConfig(c) {
      if (!c || (c.fv && !Array.isArray(c.fv)) || (c.consumi && !Array.isArray(c.consumi))) throw new Error('fv e consumi devono essere elenchi');
      const el = (l) => (l || []).map((x) => (typeof x === 'string' ? { id: x } : x)).filter((x) => x?.id);
      this._c = { ...BASE, ...c, fv: el(c.fv).slice(0, 3), consumi: el(c.consumi) };
      this._batt = !!this._c.batt_soc; this._haRete = !!(this._c.rete || this._c.rete_ceduta);
      this._bw = !!(this._c.batt_w || this._c.batt_carica || this._c.batt_scarica);
      this._schede = SCHEDE.filter(([k]) => k !== 'livelli' || this._batt);
      this._elenco = [...this._c.fv.map((x) => x.id), ...this._c.consumi.map((x) => x.id), ...['casa', 'rete', 'rete_ceduta', 'batt_soc', 'batt_w', 'batt_carica', 'batt_scarica', 'fv_oggi', 'casa_oggi', 'rete_oggi'].map((k) => this._c[k])].filter(Boolean);
      const scheda = this._tab; this._num.clear(); this._top = null;
      this._disegna(this._schede.some(([k]) => k === scheda) ? scheda : 'riepilogo');
      if (this._hass) { this._aggiorna(); this._storico(); }
    }
    set hass(h) {
      const prima = this._hass; this._hass = h;
      if (!this._c) return;
      if (!prima) { this._aggiorna(); if (this.isConnected) this._storico(); return; }
      if (!this._ta && this._elenco.some((e) => prima.states[e] !== h.states[e])) this._ta = setTimeout(() => { this._ta = 0; this._aggiorna(); }, 500);
    }
    connectedCallback() {
      this._ro ||= new ResizeObserver(() => this._layout());
      this._io ||= new IntersectionObserver((e) => { this._vis = e[e.length - 1].isIntersecting; this._anima(); });
      this._ro.observe(this); this._io.observe(this);
      this._onVis ||= () => { this._anima(); if (!document.hidden && Date.now() - (this._tStat || 0) > 300000) this._storico(); };
      document.addEventListener('visibilitychange', this._onVis);
      this._t1 = setInterval(() => this._ora(), 5000);
      this._t2 = setInterval(() => { if (!document.hidden) { this._top = null; this._storico(); } }, 300000);
      this._ora();
      if (this._hass && this._c) this._storico();
    }
    disconnectedCallback() {
      this._ro.disconnect(); this._io.disconnect();
      document.removeEventListener('visibilitychange', this._onVis);
      clearInterval(this._t1); clearInterval(this._t2);
      cancelAnimationFrame(this._raf); this._raf = 0; this._vis = false;
    }

    // ---------- lettura stati ----------
    _s(e) { return e ? this._hass?.states[e] : undefined; }
    _v(e, unita) {
      const s = this._s(e);
      if (!s || s.state === '' || s.state == null) return null;
      const n = Number(s.state);
      return Number.isFinite(n) ? n * (unita?.[s.attributes?.unit_of_measurement] ?? 1) : null;
    }
    _dati() {
      const c = this._c, w = (e) => this._v(e, POT), pos = (x) => (x == null ? null : Math.max(0, x));
      const d = { fvs: c.fv.map((x) => w(x.id)) };
      d.fv = somma(d.fvs);
      const netta = c.rete ? w(c.rete) : null, r = netta == null ? null : netta * (c.inverti_rete ? -1 : 1);
      d.ri = pos(r); d.ex = c.rete_ceduta ? pos(w(c.rete_ceduta)) : r == null ? null : Math.max(0, -r);
      d.soc = this._v(c.batt_soc);
      if (c.batt_carica || c.batt_scarica) d.bw = somma([w(c.batt_carica), w(c.batt_scarica) == null ? null : -Math.abs(w(c.batt_scarica))]);
      else { const b = w(c.batt_w); d.bw = b == null ? null : b * (c.inverti_batt ? -1 : 1); }
      d.casa = c.casa ? w(c.casa) : d.fv == null && r == null ? null : Math.max(0, (d.fv || 0) + (d.ri || 0) - (d.ex || 0) - (d.bw || 0));
      // quanta parte della casa va avanti senza la rete, adesso
      d.auto = !d.casa ? null : this._haRete ? (d.ri == null ? null : clamp(1 - d.ri / d.casa, 0, 1) * 100) : d.fv == null ? null : clamp(d.fv / d.casa, 0, 1) * 100;
      d.st = (d.bw ?? 0) > 30 ? 'car' : (d.bw ?? 0) < -30 ? 'sca' : 'rip';
      d.anello = this._batt ? d.soc : d.auto;
      // i tre apparecchi che consumano di piu': l'ordine si rivede ogni cinque minuti, cosi' le righe non saltano
      if (!this._top?.length) this._top = c.consumi.map((x) => ({ ...x, w: w(x.id) })).filter((x) => x.w != null).sort((a, b) => b.w - a.w).slice(0, 3);
      d.top = this._top.map((x) => ({ ...x, w: w(x.id) }));
      d.altro = d.casa == null ? null : Math.max(0, d.casa - (somma(d.top.map((x) => x.w)) || 0));
      return d;
    }

    // ---------- struttura ----------
    _disegna(scheda) {
      const c = this._c, F = c.fv, batt = this._batt, rete = this._haRete, righe = Math.min(3, c.consumi.length);
      const n = (k) => `<span data-n="${k}">–</span>`, piu = (e) => (e ? ` data-more="${esc(e)}"` : '');
      const riga = (lab, k, u, e) => `<div class="row"${piu(e)}><span>${lab}</span><b>${n(k)}<span class="u">${u}</span></b></div>`;
      const ore = '<div class="ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>';
      const barre = (id) => `<div class="bars" id="${id}">${Array.from({ length: 24 }, (_, i) => `<i style="--v:0;--i:${i}"></i>`).join('')}</div>${ore}`;
      const lungo = (this._lungo = (2 * Math.PI * R * SWEEP) / 360);
      const ticks = Array.from({ length: 61 }, (_, i) => {
        const g = A0 + (SWEEP * i) / 60, [x0, y0] = pt(R + 18, g), [x1, y1] = pt(R + (i % 6 ? 22 : 27), g);
        return `<line class="tick"${i % 60 ? '' : ' visibility="hidden"'} style="--i:${i}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
      }).join('');
      const gm = A0 + (SWEEP * c.soc_minimo) / 100, [mx0, my0] = pt(R - 12, gm), [mx1, my1] = pt(R + 12, gm);
      const nodo = (id, col, ico, nome, k, sotto, e, cls = '') => `<div class="node ${cls}" id="${id}" style="--c:var(--${col})"${piu(e)}><div class="t"><ha-icon icon="${ico}"></ha-icon><span class="nd">${esc(nome)}</span></div><div class="p">${n(k)}<span class="u">W</span></div><div class="d" id="d-${id}">${sotto}</div></div>`;

      this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card><div class="app ${esc(c.effetti)}">
<div class="sky"></div>
<header><div class="l"><button class="hit" id="home" data-tab="riepilogo" aria-label="Torna al riepilogo" hidden><ha-icon icon="mdi:home-outline"></ha-icon></button><span class="dot"></span><span id="tit"></span></div>
<div class="clock" id="ora"></div><button class="bell hit" data-tab="notifiche" aria-label="Notifiche"><ha-icon icon="mdi:bell-outline"></ha-icon><span class="badge" hidden></span></button></header>
<main>
<section class="view brief" data-v="riepilogo"><canvas></canvas>
 <div class="col${rete ? '' : ' solo'}">
  <div class="blk" id="b-fv" style="--c:var(--fv)"><div class="h"><ha-icon icon="mdi:white-balance-sunny"></ha-icon>Fotovoltaico</div>
   <div class="big"${piu(F[0]?.id)}>${n('fv')}<span class="u">W</span></div><div class="sub">Oggi <b>${n('fvoggi')}</b> kWh</div>${barre('h-fv')}</div>
  ${rete ? `<div class="blk rete" id="b-rete" style="--c:var(--rete)"><div class="h"><ha-icon icon="mdi:transmission-tower"></ha-icon>Rete</div>
   <div class="big"${piu(c.rete || c.rete_ceduta)}>${n('rete')}<span class="u">W</span></div><div class="sub" id="t-rete"></div></div>` : ''}
 </div>
 <div class="gw"><div class="gauge"><div class="aura"></div>
  <svg viewBox="0 0 560 530" aria-hidden="true"><defs>
   <linearGradient id="g1" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2461a6"/><stop offset=".6" stop-color="#3d86d6"/><stop offset="1" stop-color="#7cc0ff"/></linearGradient>
   <filter id="bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13"/></filter></defs>
   ${ticks}
   <path class="trk" stroke-width="26" d="${arco(R, A0, A0 + SWEEP)}"/>
   <path class="arc a" stroke="#3d86d6" opacity=".5" filter="url(#bl)" stroke-width="22" d="${arco(R, A0, A0 + SWEEP)}" stroke-dasharray="${lungo} 2000" stroke-dashoffset="${lungo}"/>
   <path class="arc a" stroke="url(#g1)" stroke-width="26" d="${arco(R, A0, A0 + SWEEP)}" stroke-dasharray="${lungo} 2000" stroke-dashoffset="${lungo}"/>
   ${batt ? `<line x1="${mx0}" y1="${my0}" x2="${mx1}" y2="${my1}" stroke="#000" stroke-width="3" opacity=".75"/>` : ''}
   <path class="trk" stroke-width="14" d="${arco(RI, 132, 228)}"/><path class="trk" stroke-width="14" d="${arco(RI, 48, -48)}"/>
   <path class="arc" id="a-fv" stroke="${COL.fv}" stroke-width="14" pathLength="100" d="${arco(RI, 132, 228)}" stroke-dasharray="0 300"/>
   <path class="arc" id="a-car" stroke="${COL.car}" stroke-width="14" pathLength="100" d="${arco(RI, 48, -48)}" stroke-dasharray="0 300"/>
   <circle class="tip0" r="9" fill="#a9d6ff"/><circle r="6" fill="#e8f4ff"/>
  </svg>
  <div class="gi sun" style="left:17%;--c:var(--fv)"><ha-icon icon="mdi:white-balance-sunny"></ha-icon></div>
  <div class="gi plug" style="left:83%;--c:var(--car)"><ha-icon icon="mdi:power-plug-outline"></ha-icon></div>
  <div class="mid"><div class="st" id="t-st"></div>
   <div class="soc"${piu(c.batt_soc)}>${n('anello')}<span class="u">%</span></div>
   <div class="v" id="t-v"></div>
   <div class="pw">${batt && this._bw ? `${n('bw')} W` : '&nbsp;'}</div><div class="pill" id="t-pill"></div>
   ${batt ? '<div class="last"><ha-icon icon="mdi:battery-check-outline"></ha-icon><span id="t-last"></span></div>' : ''}</div>
  <div class="lab" style="left:26.3%">0%</div><div class="lab" style="left:73.7%">100%</div>
 </div></div>
 <div class="col r">
  <div class="blk" id="b-car" style="--c:var(--car)"><div class="h"><ha-icon icon="mdi:power-plug-outline"></ha-icon>Consumi</div>
   <div class="big"${piu(c.casa)}>${n('casa')}<span class="u">W</span></div>
   <div class="rows">${Array.from({ length: righe }, (_, i) => `<div class="row" id="lr${i}"><span class="nd"></span><b>${n('l' + i)}<span class="u">W</span></b><i class="f"></i></div>`).join('')}</div>${barre('h-car')}</div>
  <div class="oggi"><div class="h"><ha-icon icon="mdi:calendar-today" style="color:var(--ink2)"></ha-icon>Oggi</div><div class="rows">
   ${riga('Prodotta', 'o-fv', 'kWh', c.fv_oggi)}${riga('Consumata', 'o-casa', 'kWh', c.casa_oggi)}${rete ? riga('Presa dalla rete', 'o-rete', 'kWh', c.rete_oggi) + riga('Autosufficienza', 'o-auto', '%') : ''}</div></div>
 </div>
</section>

<section class="view overview" data-v="panoramica"><canvas></canvas><div class="net${righe ? '' : ' due'}">
 <div class="pila">${F.map((x, i) => nodo(`n-fv${i}`, 'fv', 'mdi:solar-panel-large', x.nome || (F.length > 1 ? `Impianto ${i + 1}` : 'Fotovoltaico'), `nf${i}`, '', x.id)).join('')}${rete ? nodo('n-rete', 'rete', 'mdi:transmission-tower', 'Rete elettrica', 'nrete', '', c.rete || c.rete_ceduta) : ''}</div>
 <div class="pila">${nodo('n-casa', 'car', 'mdi:home-lightning-bolt-outline', 'Casa', 'ncasa', '', c.casa, 'hub')}</div>
 ${righe ? `<div class="pila">${Array.from({ length: righe }, (_, i) => nodo(`n-l${i}`, 'car', 'mdi:power-plug-outline', '', `nl${i}`, '')).join('')}${nodo('n-altro', 'car', 'mdi:dots-horizontal-circle-outline', 'Resto della casa', 'naltro', '')}</div>` : ''}
 ${batt || this._bw ? `<div class="node bank" id="n-bat"${piu(c.batt_soc || c.batt_w)}><div class="bus" id="bus"><ha-icon></ha-icon><span></span></div><div><div class="t"><ha-icon icon="mdi:battery-high"></ha-icon>Batteria</div>${batt ? `<div class="p">${n('n-soc')}<span class="u">%</span></div>` : ''}</div>${batt ? '<span class="g"><i id="mg"></i></span>' : ''}</div>` : ''}
</div></section>

${batt ? `<section class="view livelli" data-v="livelli"><div class="liv">
 <div class="tk" id="tk" style="--lc:#3474b8"><button class="tank" data-more="${esc(c.batt_soc)}" aria-label="Carica della batteria"><span class="liq"><svg class="b" viewBox="0 0 200 10" preserveAspectRatio="none"><path d="${ONDA}"/></svg><svg viewBox="0 0 200 10" preserveAspectRatio="none"><path d="${ONDA}"/></svg><span class="body"></span></span>
  ${[14, 32, 50, 66, 82].map((x, j) => `<span class="bub" style="left:${x}%;animation-delay:${-((j * 1.37) % 3.4)}s"></span>`).join('')}<span class="gl"></span><span class="pc">${n('t-soc')}<span class="u">%</span></span></button><div class="stt" id="ts"></div></div>
 <div class="dati"><div class="rows">${this._bw ? riga('Potenza', 't-w', 'W', c.batt_w || c.batt_carica) : ''}${riga('Minimo di oggi', 't-min', '%')}${riga('Massimo di oggi', 't-max', '%')}<div class="row"><span>Ultima carica completa</span><b id="t-last2">–</b></div></div>
  <div><div class="h" style="--c:var(--bat)"><ha-icon icon="mdi:chart-bar"></ha-icon>Carica di oggi</div>${barre('h-soc')}</div></div>
</div></section>` : ''}
<section class="view notifiche" data-v="notifiche"><div class="nn" id="nn"></div></section>
</main>
<nav>${this._schede.map(([k, l, i]) => `<button data-tab="${k}"><ha-icon icon="${i}"></ha-icon>${l}</button>`).join('')}<span class="ind"></span></nav>
<div class="tip"></div>
</div></ha-card>`;

      const r = this.shadowRoot;
      this.$ = (s) => r.querySelector(s);
      this._app = this.$('.app');
      this._app.style.setProperty('--nt', this._schede.length);
      this._nEl = {}; r.querySelectorAll('[data-n]').forEach((e) => { this._nEl[e.dataset.n] = e; });
      this._app.addEventListener('click', (e) => {
        const tab = e.target.closest('[data-tab]'), m = e.target.closest('[data-more]');
        if (tab) this._vai(tab.dataset.tab);
        else if (m && this._s(m.dataset.more)) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: m.dataset.more } }));
      });
      const tip = this.$('.tip');
      this._app.addEventListener('pointerover', (e) => {
        const t = e.target.closest('[data-tip]');
        tip.classList.toggle('on', !!t);
        if (!t) return;
        const a = this._app.getBoundingClientRect(), b = t.getBoundingClientRect();
        tip.textContent = t.dataset.tip;
        tip.style.left = `${clamp(b.left + b.width / 2 - a.left, 75, a.width - 75)}px`; tip.style.top = `${b.top - a.top - 4}px`;
      });
      this._app.addEventListener('pointerleave', () => tip.classList.remove('on'));
      let x0 = null, y0 = 0;
      const main = this.$('main');
      main.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      main.addEventListener('touchend', (e) => {
        if (x0 == null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
        const k = this._schede[this._schede.findIndex(([s]) => s === this._tab) + (dx < 0 ? 1 : -1)];
        if (k) this._vai(k[0]);
      }, { passive: true });
      this._htmlN = null; this._tab = null; this._h = null;
      this._vai(scheda); this._ora();
    }

    _vai(k) {
      const S = this._schede, i = S.findIndex(([s]) => s === k), j = S.findIndex(([s]) => s === this._tab);
      if (i < 0 || i === j) return;
      this._tab = k;
      this.shadowRoot.querySelectorAll('.view').forEach((v) => {
        const q = S.findIndex(([s]) => s === v.dataset.v);
        v.style.setProperty('--dx', q < i ? '-24px' : '24px'); v.classList.toggle('on', q === i);
      });
      this.shadowRoot.querySelectorAll('nav button').forEach((b, q) => { b.classList.toggle('on', q === i); b.setAttribute('aria-current', q === i ? 'page' : 'false'); });
      this.$('.ind').style.transform = `translateX(${i * 100}%)`;
      this.$('#tit').textContent = S[i][1]; this.$('#home').hidden = i === 0;   // la casetta riporta al riepilogo
      const nn = this.$('#nn');
      nn.classList.toggle('entra', k === 'notifiche');
      clearTimeout(this._te); this._te = setTimeout(() => nn.classList.remove('entra'), 2500);
      this._layout();
      clearTimeout(this._tl); this._tl = setTimeout(() => this._layout(), 560);   // la vista scorre mentre entra: si rimisura alla fine
    }
    _ora() {
      const o = this.$?.('#ora');
      if (o) o.textContent = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    }

    // ---------- numeri animati ----------
    _n(k, val, dec = 0) {
      const el = this._nEl[k];
      if (!el) return;
      const o = this._num.get(k) || {};
      if (o.a === val && o.dec === dec) return;
      const fermo = val == null || o.cur === undefined && document.hidden || this._fermo();
      Object.assign(o, { el, da: o.cur ?? 0, a: val, dec, t0: performance.now() });
      this._num.set(k, o);
      if (fermo) { o.cur = val ?? undefined; o.fine = true; el.textContent = fmt(val, dec); return; }
      o.fine = false;
      this._rn ||= requestAnimationFrame((t) => this._conta(t));
    }
    _conta(t) {
      let vivi = false;
      this._num.forEach((o) => {
        if (o.fine) return;
        const p = clamp((t - o.t0) / 900, 0, 1), e = 1 - (1 - p) ** 3;
        o.cur = o.da + (o.a - o.da) * e;
        o.el.textContent = fmt(o.cur, o.dec);
        if (p >= 1) { o.fine = true; o.cur = o.a; } else vivi = true;
      });
      this._rn = vivi ? requestAnimationFrame((x) => this._conta(x)) : 0;
    }
    _fermo() { return this._c.effetti === 'spenti' || matchMedia('(prefers-reduced-motion:reduce)').matches; }

    // ---------- aggiornamento ----------
    _aggiorna() {
      const d = (this._d = this._dati()), c = this._c, $ = this.$, scrivi = (s, t) => { const e = $(s); if (e) e.textContent = t; };
      this._app.style.setProperty('--stato', this._batt ? { car: 'var(--ok)', sca: 'var(--bat)', rip: '#6d7b88' }[d.st] : (d.ri || 0) > 30 ? 'var(--rete)' : 'var(--ok)');
      const fondo = (k, w, min) => (this[k] = Math.max(this[k] || min, w || 0));   // fondo scala che cresce con i valori visti
      const mf = fondo('_mf', d.fv, 3000), mc = fondo('_mc', d.casa, 3000);
      this._app.style.setProperty('--sole', clamp(((d.fv || 0) / mf) * 1.2, 0, 1));

      // Riepilogo
      const scambio = d.ri == null && d.ex == null ? null : (d.ex || 0) > (d.ri || 0) ? d.ex : d.ri || 0, cede = (d.ex || 0) > 30 && (d.ex || 0) > (d.ri || 0);
      this._n('fv', d.fv); this._n('rete', scambio); this._n('casa', d.casa); this._n('anello', d.anello); this._n('bw', d.bw);
      scrivi('#t-rete', scambio == null ? 'Dato non disponibile' : cede ? 'Immissione in rete' : (d.ri || 0) > 30 ? 'Prelievo dalla rete' : 'Nessuno scambio');
      scrivi('#t-st', this._batt ? (this._bw ? { car: 'In carica', sca: 'In scarica', rip: 'A riposo' }[d.st] : 'Batteria') : 'Autosufficienza');
      $('#t-v').innerHTML = this._batt ? (d.auto == null ? '&nbsp;' : `Casa autonoma al <b>${fmt(d.auto)}%</b>`) : 'della casa, adesso';
      scrivi('#t-pill', this._batt ? (d.soc == null ? 'Dato non disponibile' : d.soc >= c.soc_pieno ? 'Batteria carica' : d.soc <= c.soc_minimo ? `Sotto la soglia del ${c.soc_minimo}%` : { car: 'Si sta ricaricando', sca: 'Sta alimentando la casa', rip: 'Pronta' }[d.st]) : cede ? 'Stai immettendo in rete' : (d.ri || 0) > 30 ? 'Prelievo dalla rete' : 'Autonomo');
      const mx = Math.max(1, ...d.top.map((l) => l.w || 0));
      for (let i = 0; i < Math.min(3, c.consumi.length); i++) {
        const l = d.top[i], a = $('#lr' + i), b = $('#n-l' + i);
        a.hidden = b.hidden = !l; a.style.display = b.style.display = l ? '' : 'none';
        if (!l) continue;
        for (const e of [a, b]) { e.dataset.more = l.id; e.querySelector('.nd').textContent = l.nome || l.id; }
        this._n('l' + i, l.w); this._n('nl' + i, l.w); a.querySelector('.f').style.setProperty('--v', clamp((l.w || 0) / mx, 0, 1));
        b.classList.toggle('on', (l.w || 0) >= W_MIN);
        $('#d-n-l' + i).innerHTML = d.casa ? `<span><b>${fmt(clamp((l.w || 0) / d.casa, 0, 1) * 100)}%</b> dei consumi</span>` : '';
      }
      const q = clamp((d.anello || 0) / 100, 0, 1);
      this.shadowRoot.querySelectorAll('.arc.a').forEach((a) => { a.style.strokeDashoffset = this._lungo * (1 - q); a.style.visibility = q ? '' : 'hidden'; });
      this.shadowRoot.querySelectorAll('.tick').forEach((t, i) => t.classList.toggle('on', i / 60 <= q));
      const [tx, ty] = pt(R, A0 + SWEEP * q);
      this.shadowRoot.querySelectorAll('.gauge circle').forEach((x) => { x.setAttribute('cx', tx); x.setAttribute('cy', ty); });
      const mini = (id, w, max) => { const a = $(id); a.setAttribute('stroke-dasharray', `${clamp((w || 0) / max, 0, 1) * 100} 300`); a.style.visibility = (w || 0) > W_MIN ? '' : 'hidden'; };
      mini('#a-fv', d.fv, mf); mini('#a-car', d.casa, mc);
      $('.gi.sun').classList.toggle('on', (d.fv || 0) > W_MIN); $('.gi.plug').classList.toggle('on', (d.casa || 0) > W_MIN);

      // Panoramica
      const acceso = (id, w) => $(id)?.classList.toggle('on', Math.abs(w || 0) >= W_MIN);
      d.fvs.forEach((w, i) => { this._n('nf' + i, w); acceso('#n-fv' + i, w); $('#d-n-fv' + i).innerHTML = !(d.fv > 0) ? 'Nessuna produzione' : c.fv.length > 1 ? `<span><b>${fmt(((w || 0) / d.fv) * 100)}%</b> del totale</span>` : 'In produzione'; });
      this._n('nrete', scambio); acceso('#n-rete', scambio); scrivi('#d-n-rete', scambio == null ? 'Non disponibile' : cede ? 'Immissione' : (d.ri || 0) > 30 ? 'Prelievo' : 'Nessuno scambio');
      this._n('ncasa', d.casa); acceso('#n-casa', d.casa); $('#d-n-casa').innerHTML = d.auto == null ? 'Consumo totale' : `<span>Autonoma al <b>${fmt(d.auto)}%</b></span>`;
      this._n('naltro', d.altro); acceso('#n-altro', d.altro);
      if ($('#n-bat')) {
        this._n('n-soc', d.soc); acceso('#n-bat', d.bw); $('#mg')?.style.setProperty('--v', clamp((d.soc || 0) / 100, 0, 1));
        $('#bus ha-icon').setAttribute('icon', { car: 'mdi:arrow-down-bold', sca: 'mdi:arrow-up-bold', rip: 'mdi:minus' }[d.st]);
        scrivi('#bus span', d.st === 'rip' ? 'Batteria a riposo' : `${d.st === 'car' ? 'Carica' : 'Scarica'} ${fmt(Math.abs(d.bw))} W`);
      }

      // Livelli
      if (this._batt) {
        const t = $('#tk'); t.className = `tk ${d.soc == null ? 'off' : d.st}`;
        t.style.setProperty('--v', clamp((d.soc || 0) / 100, 0, 1)); t.style.setProperty('--lc', d.soc != null && d.soc <= c.soc_minimo ? '#c9483f' : '#3474b8');
        this._n('t-soc', d.soc); this._n('t-w', d.bw);
        scrivi('#ts', d.soc == null ? 'Non raggiungibile' : { car: 'In carica', sca: 'In scarica', rip: 'A riposo' }[d.st]);
      }
      this._oggi(); this._notifiche(); this._layout();
    }

    // totali di oggi: dal contatore giornaliero se c'e', altrimenti dalla media della potenza ora per ora
    _oggi() {
      const c = this._c, o = this._ore, e = (id, k) => this._v(id, ENE) ?? (o?.[k] ? somma(o[k]) : null);
      const fv = e(c.fv_oggi, 'fv'), casa = e(c.casa_oggi, 'casa'), rete = e(c.rete_oggi, 'preso');
      this._n('fvoggi', fv, 1); this._n('o-fv', fv, 1); this._n('o-casa', casa, 1); this._n('o-rete', rete, 1);
      this._n('o-auto', casa && rete != null ? clamp(1 - rete / casa, 0, 1) * 100 : null);
      if (!this._batt) return;
      const s = this._soc8, zero = new Date().setHours(0, 0, 0, 0), oggi = (s || []).filter((x) => x[0] >= zero).map((x) => x[1]).concat(this._d?.soc ?? []);
      this._n('t-min', oggi.length ? Math.min(...oggi) : null); this._n('t-max', oggi.length ? Math.max(...oggi) : null);
      const pieni = (s || []).filter((x) => x[1] >= c.soc_pieno), g = pieni.length ? Math.round((zero - new Date(pieni.at(-1)[0]).setHours(0, 0, 0, 0)) / 864e5) : null;
      const t = this._d?.soc >= c.soc_pieno ? 'adesso' : g != null ? (g === 0 ? 'oggi' : g === 1 ? 'ieri' : `${g} giorni fa`) : s ? 'oltre 8 giorni fa' : '–';
      this.$('#t-last').innerHTML = `Ultima carica completa <b>${t}</b>`; this.$('#t-last2').textContent = t;
    }

    // ---------- storico dal registro di Home Assistant ----------
    async _storico() {
      if (this._occupato || !this._hass?.callWS || !this._c) return;
      this._occupato = true; const c = this._c; this._tStat = Date.now();
      const ora = new Date(), zero = new Date(ora).setHours(0, 0, 0, 0), h = ora.getHours();
      const ws = (m) => this._hass.callWS(m).catch((e) => { console.warn('plancia-energia-card:', m.type, e); return null; });
      const ids = [...c.fv.map((x) => x.id), c.casa, c.rete, c.rete_ceduta, c.batt_w, c.batt_carica, c.batt_scarica].filter(Boolean);
      const [st, hi] = await Promise.all([
        ids.length ? ws({ type: 'recorder/statistics_during_period', start_time: new Date(zero).toISOString(), statistic_ids: ids, period: '5minute', types: ['mean'], units: { power: 'W' } }) : null,
        c.batt_soc ? ws({ type: 'history/history_during_period', start_time: new Date(ora - 8 * 864e5).toISOString(), end_time: ora.toISOString(), entity_ids: [c.batt_soc], minimal_response: true, no_attributes: true, significant_changes_only: false }) : null,
      ]);
      this._occupato = false;
      if (this._c !== c) { this._storico(); return; }   // configurazione cambiata nel frattempo
      const barre = (id, o, max, testo) => this.$(id)?.querySelectorAll('i').forEach((b, i) => {
        b.style.setProperty('--v', (o[i] || 0) / max); b.classList.toggle('now', i === h);
        if (i <= h && o[i] != null) b.dataset.tip = testo(i, o[i]); else delete b.dataset.tip;
      });
      const orario = (i) => `${String(i).padStart(2, '0')}–${String(i + 1).padStart(2, '0')}`;
      if (st) {
        const T = new Map(), agg = (id, k, s) => (st[id] || []).forEach((r) => { if (r.mean == null) return; const t = +new Date(r.start), x = T.get(t) || {}; x[k] = (x[k] || 0) + r.mean * s; T.set(t, x); });
        c.fv.forEach((x) => agg(x.id, 'fv', 1)); if (c.casa) agg(c.casa, 'casa', 1);
        if (c.rete) agg(c.rete, 'rete', c.inverti_rete ? -1 : 1); if (c.rete_ceduta) agg(c.rete_ceduta, 'ex', 1);
        if (c.batt_carica || c.batt_scarica) { agg(c.batt_carica, 'bw', 1); agg(c.batt_scarica, 'bw', -1); } else if (c.batt_w) agg(c.batt_w, 'bw', c.inverti_batt ? -1 : 1);
        const o = (this._ore = {}), metti = (k, t, w) => { (o[k] ||= Array(24).fill(0))[new Date(t).getHours()] += w / 12000; };
        T.forEach((x, t) => {
          if (x.fv != null) metti('fv', t, Math.max(0, x.fv));
          if (x.rete != null) metti('preso', t, Math.max(0, x.rete));
          const casa = c.casa ? x.casa : Math.max(0, (x.fv || 0) + (x.rete || 0) - (x.ex || 0) - (x.bw || 0));
          if (casa != null) metti('casa', t, casa);
        });
        for (const [id, k, nome] of [['#h-fv', 'fv', 'Prodotti'], ['#h-car', 'casa', 'Consumati']]) if (o[k]) barre(id, o[k], Math.max(0.05, ...o[k]), (i, v) => `${nome} ${orario(i)}: ${fmt(v, 2)} kWh`);
      }
      if (hi) {
        const p = (hi[c.batt_soc] || []).map((r) => [(r.lc ?? r.lu) * 1000, r.s === '' ? NaN : Number(r.s)]), ok = (this._soc8 = p.filter((x) => Number.isFinite(x[1])));
        const S = Array(24).fill(null); let ult = null, k = 0;
        for (let i = 0; i <= h; i++) { const fine = zero + (i + 1) * 36e5; while (k < ok.length && ok[k][0] < fine) ult = ok[k++][1]; S[i] = ult; }
        barre('#h-soc', S, 100, (i, v) => `Ore ${orario(i)}: ${fmt(v)}%`);
        // piena e scarica contano una volta sola, finche' la carica non si allontana davvero dalla soglia
        const ev = []; let piena = null, bassa = null, persa = false;
        p.forEach(([t, v], i) => {
          if (!Number.isFinite(v)) { if (i && !persa) ev.push([t, 'avviso', 'Batteria non raggiungibile']); persa = true; return; }
          if (persa && i) ev.push([t, 'okk', 'Batteria di nuovo raggiungibile']); persa = false;
          if (v >= c.soc_pieno) { if (piena === false) ev.push([t, 'okk', 'Batteria piena']); piena = true; } else if (v < c.soc_pieno - 5 || piena === null) piena = false;
          if (v <= c.soc_minimo) { if (bassa === false) ev.push([t, 'avviso', `Batteria sotto il ${c.soc_minimo}%`]); bassa = true; } else if (v > c.soc_minimo + 5 || bassa === null) bassa = false;
        });
        this._eventi = ev.reverse().slice(0, 25);
      } else if (c.batt_soc) this._eventi = [];
      if (this._d) { this._oggi(); this._notifiche(); }
    }

    // ---------- notifiche ----------
    _notifiche() {
      const d = this._d, c = this._c, a = [], add = (lv, ic, t, s, e) => a.push({ lv, ic, t, s, e });
      const perso = (id, nome) => { if (id && ['unavailable', undefined].includes(this._s(id)?.state)) add('avviso', 'mdi:lan-disconnect', `${nome}: nessun dato`, 'Il sensore non risponde', id); };
      c.fv.forEach((x, i) => perso(x.id, x.nome || (c.fv.length > 1 ? `Impianto ${i + 1}` : 'Fotovoltaico')));
      perso(c.casa, 'Consumo casa'); perso(c.rete, 'Rete elettrica'); perso(c.batt_soc, 'Batteria');
      if (d.soc != null && d.soc <= c.soc_minimo) add('avviso', 'mdi:battery-alert-variant-outline', 'Batteria sotto soglia', `${fmt(d.soc)}%, soglia ${c.soc_minimo}%`, c.batt_soc);
      if ((d.ri || 0) > 30) add('info', 'mdi:transmission-tower', 'Prelievo dalla rete', `${fmt(d.ri)} W in questo momento`, c.rete);
      const seri = a.filter((x) => x.lv !== 'info').length, bd = this.$('.badge');
      this._app.style.setProperty('--sem', seri ? 'var(--avv)' : 'var(--ok)'); bd.hidden = !seri; bd.textContent = seri;
      const LV = { avviso: 'Avviso', info: 'Informazione' }, ICO = { avviso: 'mdi:alert-outline', okk: 'mdi:check-circle-outline' };
      const q = (t) => new Date(t).toLocaleString('it-IT', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const html = `<div class="hero"><ha-icon icon="${seri ? 'mdi:shield-alert-outline' : 'mdi:shield-check-outline'}"></ha-icon><div>${seri ? `${seri} ${seri === 1 ? 'avviso attivo' : 'avvisi attivi'}` : 'Tutto regolare'}<small>Impianto sotto controllo</small></div></div>
${a.map((x, i) => `<button class="al ${x.lv}" style="--i:${i}" data-more="${esc(x.e)}"><ha-icon icon="${x.ic}"></ha-icon><span class="x">${esc(x.t)}<small>${esc(x.s)}</small></span><span class="lv">${LV[x.lv]}</span></button>`).join('')}
${this._batt ? `<h3>Batteria, ultimi 8 giorni</h3>${this._eventi == null ? '<div class="sub">Caricamento dello storico…</div>' : this._eventi.length ? this._eventi.map(([t, lv, tx], i) => `<div class="al ${lv}" style="--i:${i}"><ha-icon icon="${ICO[lv]}"></ha-icon><span class="x">${esc(tx)}</span><span class="lv">${q(t)}</span></div>`).join('') : '<div class="sub">Nessun evento registrato.</div>'}` : ''}`;
      if (html !== this._htmlN) { this._htmlN = html; this.$('#nn').innerHTML = html; }
    }

    // ---------- flussi di particelle ----------
    // sugli schermi stretti la scheda e' alta quanto il suo riepilogo, cosi' non si deve scorrere al suo interno
    _altezza() {
      let h = this._c.altezza;
      if (!h) {
        const v = this.$('.brief'), w = this._app.clientWidth, y = v.getBoundingClientRect().top - v.scrollTop;
        h = w > 760 ? '740px' : `${Math.ceil(106 + 16 + Math.max(...[...v.querySelectorAll('.blk,.oggi,.gw')].map((e) => e.getBoundingClientRect().bottom - y)))}px`;
      }
      if (h !== this._h) { this._h = h; this._app.style.setProperty('--h', h); }
    }
    _layout() {
      if (!this._d || !this.isConnected || !this.offsetWidth) return;
      this._altezza();
      const v = this.$('.view.on'), cv = v?.querySelector('canvas');
      this._cv = cv || null; this._flussi = []; this._quad = null;
      if (cv && this._c.effetti !== 'spenti') {
        const o = v.getBoundingClientRect(), w = v.clientWidth, net = this._tab === 'panoramica' ? v.querySelector('.net') : null, d = this._d;
        const h = Math.max(v.clientHeight, net ? net.offsetHeight + 16 : v.scrollHeight), dpr = Math.min(devicePixelRatio || 1, this._c.effetti === 'leggeri' ? 1 : 1.75);
        if (cv._w !== w || cv._h !== h || cv._d !== dpr) { Object.assign(cv, { _w: w, _h: h, _d: dpr, width: w * dpr, height: h * dpr }); cv.style.width = `${w}px`; cv.style.height = `${h}px`; }
        const box = (s) => { const e = this.$(s); if (!e || !e.offsetParent && e.style.display === 'none') return null; const r = e.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top + v.scrollTop; return { x, y, r: x + r.width, b: y + r.height, cx: x + r.width / 2, cy: y + r.height / 2, w: r.width }; };
        const fl = (p, col, W, base) => {
          const vecchio = this._pt?.[this._flussi.length], { r: via, tot: lung } = passi(p), a = Math.abs(W || 0);
          this._flussi.push({ p, via, col, W: a, base, n: a >= W_MIN ? clamp(Math.round(3 + Math.sqrt(a) / 7 * clamp(lung / 160, 0.6, 2.6)), 3, 26) : 0, sp: (0.13 + Math.min(0.3, Math.sqrt(a) / 330)) * clamp(170 / Math.max(60, lung), 0.45, 1.5), f: vecchio?.f || 0 });
        };
        const giro = (p, inv) => (inv ? [p[6], p[7], p[4], p[5], p[2], p[3], p[0], p[1]] : p), cede = (d.ex || 0) > (d.ri || 0), scambio = cede ? d.ex : d.ri;
        if (this._tab === 'riepilogo') {
          const g = box('.gauge'), s = g.w / 560, P = (r, a) => { const [x, y] = pt(r, a); return [g.x + x * s, g.y + y * s]; };
          this._quad = { P, s, q: clamp((d.anello || 0) / 100, 0, 1), W: this._batt ? d.bw || 0 : 0 };
          if (w > 760) {
            const f = box('#b-fv'), c = box('#b-car'), r = box('#b-rete'), [ax, ay] = P(RI, 196), [bx, by] = P(RI, -16), [ex, ey] = P(RI, 140);
            fl([f.r - 6, f.y + 46, f.r + (ax - f.r) * 0.55, f.y + 46, ax - 90 * s, ay, ax, ay], 'fv', d.fv);
            fl([bx, by, bx + 90 * s, by, c.x + (bx - c.x) * 0.45, c.y + 58, c.x + 36, c.y + 58], 'car', d.casa);
            if (r) fl(giro([r.x + 150, r.y + 52, ex - 170 * s, r.y + 52, ex - 80 * s, ey + 20 * s, ex, ey], cede), cede ? 'ok' : 'rete', scambio);
          }
        } else if (this._tab === 'panoramica') {
          const H = (a, b, da, db, col, W, inv) => { if (!a || !b) return; const m = (b.x - a.r) * 0.5; fl(giro([a.r, a.cy + da, a.r + m, a.cy + da, b.x - m, b.cy + db, b.x, b.cy + db], inv), col, W, true); };
          const hub = box('#n-casa'), sx = this._c.fv.length + (this._haRete ? 1 : 0), pos = (i, n) => (i - (n - 1) / 2) * 13;
          this._c.fv.forEach((_, i) => H(box('#n-fv' + i), hub, 0, pos(i, sx), 'fv', d.fvs[i]));
          if (this._haRete) H(box('#n-rete'), hub, 0, pos(sx - 1, sx), cede ? 'ok' : 'rete', scambio, cede);
          const dx = d.top.length + 1; if (this._c.consumi.length) { d.top.forEach((l, i) => H(hub, box('#n-l' + i), pos(i, dx), 0, 'car', l.w)); H(hub, box('#n-altro'), pos(dx - 1, dx), 0, 'car', d.altro); }
          const bat = box('#n-bat');
          if (bat) { this.$('#bus').style.left = `${hub.cx - bat.x}px`; const bus = box('#bus'), m = (bus.y - hub.b) / 3; fl(giro([hub.cx, hub.b, hub.cx, hub.b + m, hub.cx, bus.y - m, hub.cx, bus.y], (d.bw || 0) < 0), 'bat', d.bw, true); }
        }
        this._pt = this._flussi;
      }
      this._anima();
    }

    _anima() {
      const attivo = this._vis !== false && !document.hidden && this._cv && this.isConnected;
      if (!attivo) { cancelAnimationFrame(this._raf); this._raf = 0; return; }
      if (this._fermo()) { this._tela(0); return; }
      if (!this._raf) { this._tf = 0; this._raf = requestAnimationFrame((t) => this._giro(t)); }
    }
    _giro(t) {
      this._raf = requestAnimationFrame((x) => this._giro(x));
      const passo = this._c.effetti === 'leggeri' ? 48 : 20;
      if (t - this._tf < passo) return;
      const dt = Math.min(0.1, (t - (this._tf || t)) / 1000);
      this._tf = t;
      this._tela(dt);
    }
    _alone(k) {
      this._sp ||= {};
      if (this._sp[k]) return this._sp[k];
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16), h = COL[k] || k;
      r.addColorStop(0, '#fff'); r.addColorStop(0.18, h); r.addColorStop(0.45, h + '55'); r.addColorStop(1, h + '00');
      g.fillStyle = r; g.fillRect(0, 0, 32, 32);
      return (this._sp[k] = c);
    }
    _tela(dt) {
      const cv = this._cv, g = cv?.getContext('2d');
      if (!g) return;
      g.setTransform(cv._d, 0, 0, cv._d, 0, 0);
      g.clearRect(0, 0, cv._w, cv._h);
      g.globalCompositeOperation = 'lighter';
      for (const f of this._flussi) {
        if (f.base || f.n) {
          g.globalAlpha = f.n ? 0.4 : 0.22; g.strokeStyle = f.n ? COL[f.col] : '#8fa3b5'; g.lineWidth = f.n ? 1 + Math.min(2, f.W / 2500) : 1;
          g.beginPath(); g.moveTo(f.p[0], f.p[1]); g.bezierCurveTo(...f.p.slice(2)); g.stroke();
        }
        if (!f.n) continue;
        f.f = (f.f + dt * f.sp) % 1;
        const im = this._alone(f.col);
        for (let i = 0; i < f.n; i++) {
          const t = (f.f + i / f.n) % 1, s = t * 60, h = Math.floor(s), A = f.via[h], B = f.via[h + 1] || A, x = A[0] + (B[0] - A[0]) * (s - h), y = A[1] + (B[1] - A[1]) * (s - h), z = 9 + ((i * 7) % 5);
          g.globalAlpha = Math.min(1, t * 18, (1 - t) * 18) * 0.95;
          g.drawImage(im, x - z / 2, y - z / 2, z, z);
        }
      }
      const Q = this._quad;
      if (Q && Q.q > 0.02 && Math.abs(Q.W) > 30) {
        // comete lungo l'anello: verso la punta in carica, verso lo zero in scarica
        this._fa = ((this._fa || 0) + dt * (0.07 + Math.min(0.22, Math.sqrt(Math.abs(Q.W)) / 420)) / Math.max(0.25, Q.q)) % 1;
        const im = this._alone('#a5d4ff'), carica = Q.W > 0;
        for (let k = 0; k < 3; k++) for (let j = 0; j < 20; j++) {
          const t = (this._fa + k / 3) % 1 - (j * 0.0065) / Q.q;
          if (t < 0) continue;
          const [x, y] = Q.P(R, A0 + SWEEP * Q.q * (carica ? t : 1 - t)), z = (26 - j) * Q.s;
          g.globalAlpha = (1 - j / 20) * 0.62 * Math.min(1, (1 - t) * 9, t * 12);
          g.drawImage(im, x - z / 2, y - z / 2, z, z);
        }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }

  if (!customElements.get('plancia-energia-card')) customElements.define('plancia-energia-card', PlanciaEnergiaCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === 'plancia-energia-card')) window.customCards.push({ type: 'plancia-energia-card', name: 'Plancia Energia', description: 'Fotovoltaico, rete, batteria e consumi con flussi animati', preview: false });
})();
