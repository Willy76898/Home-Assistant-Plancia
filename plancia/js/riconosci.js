// Capisce da solo che cosa c'e' in casa: stanze, luci, prese, clima, energia, sicurezza...
// Entra l'elenco delle entita', esce il "modello" della casa, che la persona puo' correggere.
import { FOTO } from './schede.js';

const semplice = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_.\-]+/g, ' ').replace(/\s+/g, ' ').trim();
export const maiuscola = s => s ? s[0].toUpperCase() + s.slice(1) : s;

// parole che identificano una stanza -> foto, icona, nome da usare se in Home Assistant non ci sono aree
const STANZE = [
  [/soggiorno|salotto|living|sala\b|taverna|salone/, 'stanza_salotto', 'mdi:sofa', 'Soggiorno'],
  [/cucina|kitchen|pranzo|dining|tinello/, 'cucina', 'mdi:silverware-fork-knife', 'Cucina'],
  [/bagno|bathroom|doccia|\bwc\b|toilet/, 'stanza_bagno', 'mdi:shower', 'Bagno'],
  [/comodino/, 'luce_comodino', 'mdi:bed', 'Camera'],
  [/camera|cameretta|bedroom|matrimoniale|ospiti|guest|letto|figli|bimb/, 'luce_camera', 'mdi:bed', 'Camera'],
  [/studio|ufficio|office/, 'stanza_studio', 'mdi:desk', 'Studio'],
  [/caldaia|centrale termica|boiler|locale tecnico|contator|cantina|cellar|basement|sottoscala/, 'stanza_caldaia', 'mdi:water-boiler', 'Locale tecnico'],
  [/lavanderia|laundry|ripostiglio|dispensa/, 'lavatrice_off', 'mdi:washing-machine', 'Lavanderia'],
  [/ingresso|corridoio|hall|entrata|disimpegno|scale\b|scala\b|landing/, 'luce_ingresso', 'mdi:door', 'Ingresso'],
  [/garage|box auto|rimessa|carport/, 'auto', 'mdi:garage', 'Garage'],
  [/orto\b|serra\b|greenhouse/, 'luce_orto', 'mdi:sprout', 'Orto'],
  [/giardino|garden|prato/, 'luce_giardino', 'mdi:tree', 'Giardino'],
  [/cortile|esterno|outdoor|terrazz|balcone|veranda|portico|piscina|patio|outside/, 'stanza_cortile', 'mdi:home-outline', 'Esterno'],
];
const ESTERNE = /esterno|outdoor|outside|giardino|garden|cortile|terrazz|balcone|orto\b|portico|patio|piscina/;
export const datiStanza = nome => { const r = STANZE.find(([re]) => re.test(semplice(nome))); return { foto: r?.[1] ?? 'luce_ingresso', icona: r?.[2] ?? 'mdi:home', esterna: ESTERNE.test(semplice(nome)) }; };
export const FOTO_STANZE = Object.keys(FOTO).filter(f => /^(stanza_|luce_|cucina|scena_|camino_on|puffer|lavatrice_off|auto$|console|server|tapis)/.test(f));

const SCARTA = /child.?lock|blocco bambini|\bled\b|indicator|indicatore|do not disturb|non disturbare|shuffle|repeat|ripeti|motion ?detect|auto ?update|aggiornamento auto|inching|pulse|\bbeep\b|buzzer|identify|identifica|restart|riavvi|firmware|permit join|\bwifi\b|backlight|power ?on ?behavio|adaptive|intercept|crossfade|loudness|night ?sound|speech|sub gain|surround|record|registra|privacy|status light|smart learning|overload|debug|test\b/;
const LUCE = /\bluc[ei]\b|\blamp|\blight|farett|\bfaro\b|\bfari\b|applique|plafoniera|abat|lampad|illumin|neon\b|striscia/;
const VARCO = /cancell|\bgate\b|portone|garage|basculante|serratura|apriporta|pedonale|\bporta\b|\bdoor\b/;
const DELICATO = /frigo|fridge|freezer|congelat|server|router|modem|\bnas\b|\bpc\b|desktop|computer|proxmox|caldaia|pompa|allarme|principale|generale|\bmain\b|inverter|ups\b/;

const ICONE = { luce: 'mdi:lightbulb', clima: 'mdi:thermostat', tapparella: 'mdi:window-shutter', varco: 'mdi:gate', delicato: 'mdi:power-plug', interruttore: 'mdi:power-plug', ventola: 'mdi:fan', media: 'mdi:speaker', aspirapolvere: 'mdi:robot-vacuum', potenza: 'mdi:flash', telecamera: 'mdi:cctv', acqua: 'mdi:water-alert', fumo: 'mdi:smoke-detector', gas: 'mdi:gas-cylinder', apertura: 'mdi:door-open', movimento: 'mdi:motion-sensor', pianta: 'mdi:flower' };
const ICONE_NOME = [[/\btv\b|television|televis/, 'mdi:television'], [/lavastov|dishwash/, 'mdi:dishwasher'], [/lavatri|washing|washer/, 'mdi:washing-machine'], [/asciugatr|dryer/, 'mdi:tumble-dryer'], [/frigo|fridge|freezer|congelat/, 'mdi:fridge'], [/forno|oven/, 'mdi:stove'], [/caff|coffee/, 'mdi:coffee-maker'], [/camino|fireplace|stufa/, 'mdi:fireplace'], [/cancell|gate/, 'mdi:gate'], [/garage|basculante/, 'mdi:garage'], [/amplific|stereo|\bavr\b/, 'mdi:speaker'], [/\bpc\b|desktop|computer/, 'mdi:desktop-tower'], [/server|nas\b/, 'mdi:server'], [/router|modem/, 'mdi:router-wireless'], [/irrigaz|sprinkler/, 'mdi:sprinkler'], [/pompa|pump/, 'mdi:pump'], [/comodino|abat/, 'mdi:lamp'], [/scrivania|desk/, 'mdi:desk-lamp'], [/piantana|floor/, 'mdi:floor-lamp'], [/ventil|fan\b/, 'mdi:fan'], [/albero|natale|christmas/, 'mdi:pine-tree'], [/tapis|treadmill/, 'mdi:run-fast'], [/condizion|split|\bac\b|clima/, 'mdi:air-conditioner'], [/portone|serratura|lock|pedonale/, 'mdi:door']];

/** Tipo di ogni entita': null = non serve nelle stanze. */
function tipo(e) {
  const t = e.testo, c = e.classe;
  if (e.categoria || SCARTA.test(t) && !['light', 'climate', 'cover', 'lock'].includes(e.dom)) return null;
  switch (e.dom) {
    case 'light': return 'luce';
    case 'climate': return 'clima';
    case 'cover': return ['garage', 'gate', 'door'].includes(c) || VARCO.test(t) ? 'varco' : 'tapparella';
    case 'lock': return 'varco';
    case 'switch': case 'input_boolean': if (e.dom === 'input_boolean') return null; return VARCO.test(t) ? 'varco' : LUCE.test(t) ? 'luce' : DELICATO.test(t) ? 'delicato' : 'interruttore';
    case 'fan': return 'ventola';
    case 'media_player': return 'media';
    case 'vacuum': return 'aspirapolvere';
    case 'camera': return 'telecamera';
    case 'binary_sensor': return { moisture: 'acqua', smoke: 'fumo', gas: 'gas', carbon_monoxide: 'gas', door: 'apertura', window: 'apertura', garage_door: 'apertura', opening: 'apertura', motion: 'movimento', occupancy: 'movimento', presence: 'movimento' }[c] ?? null;
    case 'sensor':
      if (c === 'temperature') return 'temperatura';
      if (c === 'humidity') return 'umidita';
      if (c === 'moisture') return 'pianta';
      if (c === 'power') return 'potenza';
      return null;
    default: return null;
  }
}
const CLASSE_DA_UNITA = { W: 'power', kW: 'power', kWh: 'energy', Wh: 'energy', MWh: 'energy', '°C': 'temperature', '°F': 'temperature' };

/** Porta tutto nella stessa forma, che i dati arrivino da Home Assistant o da entita.txt. */
export function normalizza({ stati, aree = [], dispositivi = [], registro = [] }) {
  const A = Object.fromEntries(aree.map(a => [a.area_id, a.name])), D = Object.fromEntries(dispositivi.map(d => [d.id, d])), R = Object.fromEntries(registro.map(r => [r.entity_id, r])), out = [];
  for (const s of stati) {
    const id = s.entity_id, r = R[id] || {}, d = D[r.device_id] || {}, a = s.attributes || {};
    if (r.hidden_by || r.disabled_by) continue;
    const nome = String(r.name || a.friendly_name || id.split('.')[1].replace(/_/g, ' '));
    const e = { id, dom: id.split('.')[0], nome, unita: a.unit_of_measurement || '', classe: a.device_class || CLASSE_DA_UNITA[a.unit_of_measurement] || '', area: A[r.area_id || d.area_id] || '', categoria: r.entity_category || '', dev: r.device_id || '', devNome: d.name_by_user || d.name || '', marca: semplice(`${d.manufacturer || ''} ${d.model || ''}`), piattaforma: r.platform || '', stato: s.state, attr: a };
    e.testo = semplice(`${nome} ${id.split('.')[1]}`); out.push(e);
  }
  return out;
}

/** Nome corto da mostrare dentro la scheda della stanza ("Luce cucina" -> "Luce"). */
function breve(e, stanza) {
  let n = e.nome.replace(/\s+/g, ' ').trim();
  const via = p => { const x = n.replace(new RegExp(`(^|\\s|[-–:])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|\\s|[-–:])`, 'i'), ' ').replace(/^[\s\-–:]+|[\s\-–:]+$/g, '').replace(/\s+/g, ' '); if (x.length > 1) n = x; };
  if (stanza) via(stanza);
  n = n.replace(/\s+(power|potenza|temperature|temperatura|humidity|umidità|switch(_?\d)?|motion|movimento)$/i, m => ['potenza', 'temperatura', 'umidita', 'movimento'].includes(e.tipo) ? '' : m) || n;
  n = n.replace(/\b(?:di|del|della|in)$/i, '').trim() || e.nome;
  return maiuscola(n.length > 26 ? n.slice(0, 25).trim() + '…' : n);
}

// ------------------------------------------------------------ ruoli: fotovoltaico, consumi, rete, batteria, auto...
const NO_ENERGIA = /previs|forecast|stima|estimat|picco|peak|\bmax|\bmin\b|costo|cost\b|prezzo|price|reattiv|reactive|apparent|media\b|average|fase|phase|\bl[123]\b|limit|rated|nominal|precedent|yesterday|ieri|mese|month|anno|year|settiman|week/;
const REG = {
  fv: { c: 'power', si: /solar|fotovolt|photovolt|\bpv\b|\bpv[1-9]\b|pannell|\bfv\b|produz|production/, no: /batt|rete|grid|consum|export|import|casa|load|ricarica totale/, piu: /tot|power$|potenza$|produ/, meno: /pv ?[1-9]|string|mppt|input/ },
  casa: { c: 'power', si: /(consum|carico|carichi|load|casa|house|home)/, no: /solar|\bpv|fotov|pannell|batt|grid|rete|enel|export|immis|differenz|lavatr|lavast|frigo|condiz|clima|presa|plug|\btv\b|server|inverter ?[2-9]/, piu: /casa|house|home|tot/, meno: /auto|car\b/ },
  rete: { c: 'power', si: /\bgrid\b|\brete\b|enel\b|contatore|\bmeter\b|prelev|scambio|import/, no: /batt|solar|\bpv|export|immis|immess|ceduta|return/, piu: /tot|power$|potenza$|prelev|import/, meno: /casa/ },
  rete_ceduta: { c: 'power', si: /export|immis|immess|ceduta|feed ?in|return/, no: /batt/, piu: /grid|rete|power|potenza/, meno: /zz/ },
  batt_w: { c: 'power', si: /batt/, no: /carica\b|scarica|charg|discharg|ricarica|cell|solar to|grid to/, piu: /power|potenza|tot/, meno: /[2-9]\b/ },
  batt_carica: { c: 'power', si: /batt.*(\bcarica|\bcharg|ricarica)|(\bcarica|\bcharg|ricarica).*batt|potenza ricarica/, no: /scarica|discharg|\bpv|auto|car\b|\bev\b|wallbox/, piu: /tot/, meno: /[2-9]\b/ },
  batt_scarica: { c: 'power', si: /batt.*(scarica|discharg)|(scarica|discharg).*batt|potenza scarica/, no: /zz/, piu: /tot/, meno: /[2-9]\b/ },
  fv_oggi: { c: 'energy', si: /(solar|fotovolt|\bpv\b|pannell|\bfv\b|produz|production|yield)/, no: /batt|rete|grid|consum|rest/, piu: /tot/, meno: /[2-9]\b/, oggi: true },
  casa_oggi: { c: 'energy', si: /(consum|carico|load|casa|house|home)/, no: /solar|\bpv|fotov|pannell|batt|grid|rete|enel|export|lavatr|lavast|frigo|presa|plug|daikin|clima|condiz|riscald|raffr|heat|cool|boiler|pompa|pump|auto\b|car\b/, piu: /tot|casa|house|home/, meno: /zz/, oggi: true },
  rete_oggi: { c: 'energy', si: /\bgrid\b|\brete\b|enel\b|contatore|prelev|import/, no: /batt|solar|export|immis|immess|return/, piu: /tot|import|prelev/, meno: /zz/, oggi: true },
};
const OGGI = /\boggi\b|today|daily|giornalier/;
const punti = (e, r) => !r.si.test(e.testo) || r.no.test(e.testo) || (r.c === 'power' ? e.classe !== 'power' : e.classe !== 'energy') || NO_ENERGIA.test(e.testo) || !!r.oggi !== OGGI.test(e.testo) && r.oggi ? -1 : 10 + (r.piu.test(e.testo) ? 4 : 0) - (r.meno.test(e.testo) ? 3 : 0) - (['unavailable', 'unknown'].includes(e.stato) ? 6 : 0) - e.testo.length / 60;
const migliore = (l, p) => l.map(e => [p(e), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0])[0]?.[1]?.id || '';

export const RUOLI = [   // [chiave, etichetta, spiegazione, filtro delle entita' proponibili]
  ['meteo', 'Meteo', 'Per il cielo animato in alto', e => e.dom === 'weather'],
  ['t_est', 'Temperatura esterna', 'Se manca uso quella del meteo', e => e.classe === 'temperature'],
  ['allarme', 'Antifurto', '', e => e.dom === 'alarm_control_panel'],
  ['fv', 'Fotovoltaico, potenza adesso', 'In watt o kW', e => e.classe === 'power'],
  ['fv2', 'Fotovoltaico, secondo impianto', 'Solo se ne hai più di uno', e => e.classe === 'power'],
  ['fv3', 'Fotovoltaico, terzo impianto', '', e => e.classe === 'power'],
  ['casa', 'Consumo della casa adesso', 'Se manca lo calcolo dagli altri', e => e.classe === 'power'],
  ['rete', 'Rete elettrica, prelievo adesso', 'Può essere anche negativo quando immetti', e => e.classe === 'power'],
  ['rete_ceduta', 'Rete elettrica, immissione adesso', 'Solo se è un sensore separato', e => e.classe === 'power'],
  ['batt_soc', 'Accumulo, percentuale di carica', '', e => e.unita === '%'],
  ['batt_w', 'Accumulo, potenza unica', 'Positiva quando carica', e => e.classe === 'power'],
  ['batt_carica', 'Accumulo, potenza in carica', 'Solo se è un sensore separato', e => e.classe === 'power'],
  ['batt_scarica', 'Accumulo, potenza in scarica', 'Solo se è un sensore separato', e => e.classe === 'power'],
  ['fv_oggi', 'Energia prodotta oggi', '', e => e.classe === 'energy'],
  ['casa_oggi', 'Energia consumata oggi', '', e => e.classe === 'energy'],
  ['rete_oggi', 'Energia presa dalla rete oggi', '', e => e.classe === 'energy'],
  ['auto_batt', 'Auto, batteria', '', e => e.unita === '%'],
  ['auto_km', 'Auto, autonomia', '', e => ['km', 'mi'].includes(e.unita)],
  ['auto_carica', 'Auto, in ricarica', '', e => ['binary_sensor', 'sensor'].includes(e.dom) && /caric|charg/.test(e.testo)],
];

function ruoli(L, prefs) {
  const r = {}, S = L.filter(e => e.dom === 'sensor');
  r.meteo = migliore(L.filter(e => e.dom === 'weather'), e => 10 - (e.stato === 'unavailable' ? 5 : 0) - (/hourly|orari/.test(e.testo) ? 3 : 0));
  r.allarme = migliore(L.filter(e => e.dom === 'alarm_control_panel'), e => 10 - (e.stato === 'unavailable' ? 5 : 0));
  const auto = new Set(S.filter(e => e.dev && ['km', 'mi'].includes(e.unita) && /range|autonom|odomet|contachil|mileage/.test(e.testo)).map(e => e.dev));
  r.t_est = migliore(S, e => e.classe === 'temperature' && !e.categoria && /estern|outdoor|outside|giardino|balcone|terrazz/.test(e.testo) && !auto.has(e.dev) && !/unita|unit\b|condiz|clima|percepit|apparent|feels|perceiv/.test(e.testo) ? 10 - e.testo.length / 60 - (e.stato === 'unavailable' ? 6 : 0) : -1);
  for (const k in REG) r[k] = migliore(S, e => punti(e, REG[k]));
  // piu' impianti solari senza un totale: nomi uguali tranne una parola (Est, Sud, 1, 2...)
  const f1 = S.find(e => e.id === r.fv), parole = e => semplice(e.nome).split(/\s+/);
  if (f1 && !/tot/.test(f1.testo)) { const p1 = parole(f1), altri = S.filter(e => e !== f1 && punti(e, REG.fv) > 0 && !/tot/.test(e.testo)).filter(e => { const p = parole(e); return p.length === p1.length && p.filter((x, i) => x !== p1[i]).length === 1; }); r.fv2 = altri[0]?.id || ''; r.fv3 = altri[1]?.id || ''; }
  // se il pannello Energia di Home Assistant e' configurato, i suoi sensori di potenza hanno la precedenza
  const tassi = t => (prefs?.energy_sources || []).filter(s => s.type === t).map(s => s.stat_rate).filter(i => L.some(e => e.id === i));
  const sol = tassi('solar'); if (sol.length) { r.fv = sol[0]; r.fv2 = sol[1] || ''; r.fv3 = sol[2] || ''; }
  if (tassi('grid')[0]) { r.rete = tassi('grid')[0]; r.rete_ceduta = ''; } if (tassi('battery')[0]) r.batt_w = tassi('battery')[0];
  if (r.batt_carica && r.batt_scarica) r.batt_w = ''; else { r.batt_carica = ''; r.batt_scarica = ''; }
  const conPotenza = new Set(S.filter(e => e.classe === 'power').map(e => e.dev).filter(Boolean));
  r.batt_soc = migliore(S, e => e.unita !== '%' || !/batt|\bsoc\b|state of charge|accumulo|powerwall/.test(e.testo) || /phone|telefon|iphone|tablet|watch|health|salute|\bsoh\b|cutoff|reserve|riserva|limit|target|auto\b|car\b|\bev\b|veicol|vehicle|\bmin|\bmax/.test(e.testo) ? -1 : (/\bsoc\b|state of charge|accumulo|powerwall|inverter|percentuale batteria/.test(e.testo) ? 12 : 0) + (conPotenza.has(e.dev) && !e.categoria && /solar|inverter|battery|accum|ess|energy/.test(`${e.testo} ${e.marca}`) ? 4 : 0) - e.testo.length / 50);
  if (!r.batt_soc && !(r.fv || r.casa)) { r.batt_w = r.batt_carica = r.batt_scarica = ''; }
  // automobile: serve una percentuale di batteria sullo stesso dispositivo che ha anche i chilometri
  const km = S.filter(e => ['km', 'mi'].includes(e.unita) && /range|autonom/.test(e.testo));
  for (const k of km) { const st = e => k.dev ? e.dev === k.dev : e.id.split('.')[1].slice(0, 6) === k.id.split('.')[1].slice(0, 6), b = L.find(x => x.id === migliore(S, e => st(e) && e.unita === '%' && /batt|soc|charge|caric/.test(e.testo) && !/target|limit|health|serviz|service|\b12 ?v|ausil|aux|salute/.test(e.testo) ? 10 + (e.classe === 'battery' ? 2 : 0) - e.testo.length / 60 : -1));
    if (b) { r.auto_batt = b.id; r.auto_km = k.id; r.auto_carica = L.find(e => st(e) && (e.classe === 'battery_charging' || ['binary_sensor', 'sensor'].includes(e.dom) && /in ricarica|\bcharging\b|in carica/.test(e.testo) && !e.unita))?.id || ''; break; } }
  for (const [k] of RUOLI) r[k] ||= '';
  if (r.rete && r.rete === r.casa) r.casa = '';
  return r;
}

const SCENE = [[/notte|nanna|dormi|night|sleep|goodnight/, 'scena_notte', '#8f7bff'], [/esco|uscita|fuori|away|leave|lavoro|vacanza/, 'scena_porta', '#37a6ff'], [/sveglia|giorno|morning|wake|alba|rientro|arriv|casa/, 'scena_alba', '#ffb01f'], [/cinema|film|movie|\btv\b/, 'tv_on', '#ff6ad5'], [/relax|camino|cena|roman/, 'camino_on', '#ff7a33'], [/musica|music|festa|party/, 'amplificatore', '#b48cff']];
export const aspettoScena = e => { const s = SCENE.find(([re]) => re.test(e.testo)); return { foto: s?.[1] ?? 'scena_alba', colore: s?.[2] ?? '#37a6ff' }; };

/** Dall'elenco delle entita' al modello completo della casa. */
export function riconosci(L, { aree = [], prefs = null } = {}) {
  L.forEach(e => { e.tipo = tipo(e); });
  const nomi = [...new Set([...aree.map(a => a.name), ...L.map(e => e.area).filter(Boolean)])], stanze = nomi.map(nome => ({ nome, ...datiStanza(nome), attiva: true }));
  const cerca = nomi.map(n => [semplice(n), n]).sort((a, b) => b[0].length - a[0].length);
  const UTILI = L.filter(e => e.tipo);
  for (const e of UTILI) {
    e.stanza = e.area;
    if (!e.stanza) e.stanza = cerca.find(([s]) => s.length > 2 && ` ${e.testo} `.includes(` ${s} `))?.[1] || '';
    if (!e.stanza) { // nessuna area: provo con le parole piu' comuni
      const r = STANZE.find(([re]) => re.test(e.testo));
      if (r) { const gia = stanze.find(s => STANZE.find(([re]) => re.test(semplice(s.nome))) === r); if (gia) e.stanza = gia.nome; else if (!nomi.length || ['luce', 'clima', 'temperatura', 'tapparella', 'interruttore'].includes(e.tipo)) { stanze.push({ nome: r[3], ...datiStanza(r[3]), attiva: true }); e.stanza = r[3]; } }
    }
  }
  const mod = { titolo: 'Casa', stanze, entita: L, ruoli: ruoli(L, prefs), opzioni: { inverti_rete: false, inverti_batt: false }, scene: [], prefs: !!(prefs?.energy_sources?.length || prefs?.device_consumption?.length) };
  const sc = L.filter(e => ['scene', 'script'].includes(e.dom) && SCENE.some(([re]) => re.test(e.testo)) && !/test|prova|notif/.test(e.testo)); mod.scene = sc.slice(0, 3).map(e => e.id);
  return rifinisci(mod);
}

/** Ricalcola cio' che dipende dalle scelte (nomi brevi, temperatura della stanza...). */
export function rifinisci(m) {
  for (const e of m.entita) { e.breve = e.scelto || breve(e, e.stanza); e.icona = e.attr?.icon || ICONE_NOME.find(([re]) => re.test(e.testo))?.[1] || ICONE[e.tipo] || 'mdi:circle-outline'; }
  for (const s of m.stanze) {
    const mie = m.entita.filter(e => e.stanza === s.nome && e.tipo && !e.esclusa), viva = l => l.sort((a, b) => (/unavailable|unknown/.test(a.stato) - /unavailable|unknown/.test(b.stato)) || (/cpu|device|chip|frigo|freezer|acqua|forno|disposit/.test(a.testo) - /cpu|device|chip|frigo|freezer|acqua|forno|disposit/.test(b.testo)) || a.testo.length - b.testo.length)[0]?.id || '';
    s.temp = viva(mie.filter(e => e.tipo === 'temperatura')); s.umid = viva(mie.filter(e => e.tipo === 'umidita')); s.luci = mie.filter(e => e.tipo === 'luce').map(e => e.id); s.quante = mie.length;
  }
  return m;
}

// ------------------------------------------------------------ entita.txt
const pulisci = s => String(s ?? '').replace(/[|\r\n]+/g, ' ').trim();
/** Scrive le scelte in un file di testo leggibile, che si puo' correggere a mano e ricaricare. */
export function scriviTxt(m) {
  const r = ['# La mia casa, per la Plancia di Home Assistant', '# Una riga per ogni entità:  entità | nome | tipo o classe | unità | stanza', '# Le righe che iniziano con # non contano. Per togliere un\'entità cancella la sua riga.', ''];
  const riga = e => `${e.id} | ${pulisci(e.scelto || e.nome)} | ${pulisci(e.classe)} | ${pulisci(e.unita)}`;
  for (const s of m.stanze) { r.push(`[${pulisci(s.nome)}]`, `foto = ${s.foto}`, ...(s.attiva ? [] : ["mostra = no"])); m.entita.filter(e => e.stanza === s.nome && e.tipo && !e.esclusa).forEach(e => r.push(riga(e))); r.push(''); }
  r.push('[Ruoli]'); for (const [k] of RUOLI) if (m.ruoli[k]) r.push(`${k} = ${m.ruoli[k]}`); for (const k in m.opzioni) if (m.opzioni[k]) r.push(`${k} = si`); r.push('');
  r.push('[Scenari]', ...m.scene, '', '[Escluse]', ...m.entita.filter(e => e.tipo && e.esclusa).map(e => e.id), '', '[Altre]'); m.entita.filter(e => (!e.stanza || !e.tipo) && !e.esclusa && !e.categoria && !['automation', 'update', 'button', 'event', 'zone', 'conversation'].includes(e.dom)).forEach(e => r.push(riga(e)));
  return r.join('\n') + '\n';
}
/** Legge entita.txt, sia quello scritto sopra sia un semplice elenco di entità diviso per [Stanza]. */
export function leggiTxt(testo) {
  const out = { entita: [], foto: {}, stanze: [], ruoli: {}, opzioni: {}, scene: [], escluse: [], spente: [], errori: [] }; let sez = '';
  testo.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((riga, i) => {
    const t = riga.trim(); if (!t || t.startsWith('#')) return;
    const h = t.match(/^\[(.+)\]$/); if (h) { sez = h[1].trim(); if (!/^(ruoli|scenari|altre|escluse)$/i.test(sez) && !out.stanze.includes(sez)) out.stanze.push(sez); return; }
    const kv = t.match(/^([a-z_0-9]+)\s*=\s*(.+)$/i);
    if (kv) { const [, k, v] = kv; if (/^ruoli$/i.test(sez)) { if (/^inverti_/.test(k)) out.opzioni[k] = /^(s[iì]|true|1)$/i.test(v.trim()); else if (RUOLI.some(r => r[0] === k)) out.ruoli[k] = v.trim(); else out.errori.push(`Riga ${i + 1}: "${k}" non è un ruolo che conosco`); } else if (k === 'mostra') { if (/^no$/i.test(v.trim())) out.spente.push(sez); } else if (k === 'foto' && FOTO[v.trim()]) out.foto[sez] = v.trim(); else out.errori.push(`Riga ${i + 1}: non capisco "${t}"`); return; }
    const p = t.split('|').map(x => x.trim()), id = p[0].toLowerCase();
    if (!/^[a-z_]+\.[a-z0-9_]+$/.test(id)) { out.errori.push(`Riga ${i + 1}: "${p[0]}" non è il nome di un'entità`); return; }
    if (/^scenari$/i.test(sez)) { out.scene.push(id); return; } if (/^escluse$/i.test(sez)) { out.escluse.push(id); return; }
    const st = p[4] || (/^altre$/i.test(sez) ? '' : sez); if (st && !out.stanze.includes(st)) out.stanze.push(st);
    out.entita.push({ id, nome: p[1] || '', classe: p[2] || '', unita: p[3] || '', stanza: st });
  });
  return out;
}
/** Applica un entita.txt: da solo (senza collegamento) oppure sopra quello che ha risposto Home Assistant. */
export function applicaTxt(txt, base, tieniNuove = false) {
  if (!base) {
    const guess = id => { const t = semplice(id); return /temperat/.test(t) ? 'temperature' : /umidit|humidit/.test(t) ? 'humidity' : /power|potenza|_w$/.test(t) ? 'power' : ''; };
    const stati = txt.entita.map(e => ({ entity_id: e.id, state: '', attributes: { friendly_name: e.nome || undefined, device_class: e.classe || (/^sensor/.test(e.id) ? guess(e.id) : undefined), unit_of_measurement: e.unita || undefined } }));
    for (const id of txt.scene) if (!stati.some(s => s.entity_id === id)) stati.push({ entity_id: id, state: '', attributes: {} });
    base = riconosci(normalizza({ stati }), { aree: txt.stanze.map(name => ({ name })) });
  }
  const T = Object.fromEntries(txt.entita.map(e => [e.id, e])), conStanze = txt.stanze.length > 0;
  if (conStanze) base.stanze = txt.stanze.map(nome => ({ nome, ...datiStanza(nome), ...(base.stanze.find(s => s.nome === nome) || {}), attiva: !txt.spente.includes(nome), ...(txt.foto[nome] ? { foto: txt.foto[nome] } : {}) }));
  for (const e of base.entita) { const t = T[e.id]; if (t) { if (conStanze) e.stanza = t.stanza; if (t.nome && t.nome !== e.nome) e.scelto = t.nome; if (!e.tipo && t.stanza && ['switch', 'light'].includes(e.dom)) e.tipo = 'interruttore'; e.esclusa = false; } else if (txt.escluse.includes(e.id)) { e.esclusa = true; e.stanza = ''; } else if (tieniNuove) { if (e.stanza && !txt.stanze.includes(e.stanza)) base.stanze.push({ nome: e.stanza, ...datiStanza(e.stanza), attiva: true }), txt.stanze.push(e.stanza); } else if (conStanze) { if (e.stanza) e.esclusa = true; e.stanza = ''; } }
  if (Object.keys(txt.ruoli).length) for (const [k] of RUOLI) base.ruoli[k] = txt.ruoli[k] || '';
  Object.assign(base.opzioni, txt.opzioni); if (txt.scene.length || Object.keys(txt.ruoli).length) base.scene = txt.scene.filter(id => base.entita.some(e => e.id === id));
  const noti = new Set(base.entita.map(e => e.id)); base.mancanti = [...txt.entita.map(e => e.id), ...Object.values(txt.ruoli)].filter(id => id && !noti.has(id));
  for (const k in base.ruoli) if (base.mancanti.includes(base.ruoli[k])) base.ruoli[k] = '';
  return rifinisci(base);
}
