// La pagina di installazione: collega, mostra cosa ha trovato, crea la plancia.
import { accesso, vaiAllAccesso, chiudi, apri, leggi, risorsa, salva, RISORSA, RISORSA_ENERGIA } from './collegamento.js';
import { normalizza, riconosci, rifinisci, RUOLI, FOTO_STANZE, datiStanza, scriviTxt, leggiTxt, applicaTxt } from './riconosci.js';
import { costruisci } from './viste.js';

const PERCORSO = 'plancia-casa', $ = id => document.getElementById(id);
const el = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f.filter(x => x != null)); return e; };
let ha = null, mod = null, entrata = null, esiste = false;

const MODELLO = `{% for s in states if s.domain in ['light','switch','climate','cover','lock','fan','media_player','vacuum','camera','person','weather','alarm_control_panel','scene','script','sensor','binary_sensor'] -%}
{% if s.domain not in ['sensor','binary_sensor'] or s.attributes.device_class is defined -%}
{{ s.entity_id }} | {{ s.name | replace('|',' ') }} | {{ s.attributes.device_class | default('') }} | {{ s.attributes.unit_of_measurement | default('') }} | {{ area_name(s.entity_id) or '' }}
{% endif %}{% endfor %}`;

function stato(titolo, testo, azioni = [], tipo) { const s = $('stato'); s.replaceChildren(el('h2', { textContent: titolo }), el('p', { textContent: testo }), el('div', { className: 'riga' }, ...azioni)); s.classList.toggle('hid', tipo === 'via'); }
const bottone = (t, f, pri) => el('button', { textContent: t, onclick: f, className: pri ? 'pri' : '' });
function avviso(dove, testo, ok) { const a = el('div', { className: 'av' + (ok ? ' ok' : '') }); a.append(...[testo].flat()); dove.append(a); return a; }
function scaricaFile(nome, testo, tipo = 'text/plain') { const u = URL.createObjectURL(new Blob([testo], { type: `${tipo};charset=utf-8` })), a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5e3); }

// ------------------------------------------------------------ disegno della pagina
const opzione = (v, t, sel) => el('option', { value: v, textContent: t, selected: v === sel });
function sceltaStanza(e) { const s = el('select', { ariaLabel: `Stanza di ${e.nome}`, onchange: () => { e.stanza = s.value === '-' ? '' : s.value; e.esclusa = s.value === '-'; aggiorna(); } }); s.append(opzione('', 'Nessuna stanza', e.esclusa ? '-' : e.stanza), ...mod.stanze.map(x => opzione(x.nome, x.nome, e.stanza)), opzione('-', 'Non mostrare mai', e.esclusa ? '-' : '')); return s; }
const rigaEntita = e => el('div', {}, el('span', { textContent: e.scelto || e.nome }), el('code', { textContent: e.id }), sceltaStanza(e));
const contaTipo = (l, t, uno, tanti) => { const n = l.filter(e => t.includes(e.tipo)).length; return n ? `${n} ${n === 1 ? uno : tanti}` : null; };
let aperte = new Set();

function aggiorna() {
  rifinisci(mod); $('lavoro').classList.remove('hid');
  const vis = mod.entita.filter(e => e.tipo && !e.esclusa), n = (t) => vis.filter(e => t.includes(e.tipo)).length;
  const N = [[mod.stanze.filter(s => s.attiva && s.quante).length, 'stanze', 'stanza'], [n(['luce']), 'luci', 'luce'], [n(['interruttore', 'delicato']), 'prese e interruttori', 'presa'], [n(['clima']), 'climatizzatori e termostati', 'climatizzatore'], [n(['temperatura']), 'temperature', 'temperatura'], [n(['apertura', 'movimento', 'acqua', 'fumo', 'gas', 'telecamera']), 'sensori di sicurezza', 'sensore di sicurezza'], [n(['media']), 'musica e TV']];
  $('numeri').replaceChildren(...N.filter(x => x[0]).map(([v, t, u]) => el('div', {}, el('b', { textContent: v }), el('span', { textContent: v === 1 && u || t }))));
  $('avvisi').replaceChildren();
  if (!vis.length) avviso($('avvisi'), 'Non ho trovato dispositivi da mostrare. Controlla che l\'elenco sia completo.');
  else if (!mod.stanze.some(s => s.quante)) avviso($('avvisi'), 'I tuoi dispositivi non sono ancora divisi per stanza. Puoi farlo qui sotto, in "Stanze".');
  if (mod.mancanti?.length) avviso($('avvisi'), `Nel file ci sono ${mod.mancanti.length} entità che in Home Assistant non esistono: ${mod.mancanti.slice(0, 8).join(', ')}${mod.mancanti.length > 8 ? '…' : ''}`);
  (mod.errori || []).slice(0, 6).forEach(x => avviso($('avvisi'), x));
  $('stanze').replaceChildren(...mod.stanze.map(s => {
    const mie = mod.entita.filter(e => e.stanza === s.nome && e.tipo && !e.esclusa), im = el('div', { className: 'im' }); im.style.backgroundImage = `url(foto/${s.foto}.jpg)`;
    const f = el('select', { ariaLabel: `Foto di ${s.nome}`, onchange: () => { s.foto = f.value; aggiorna(); } }); f.append(...FOTO_STANZE.map(x => opzione(x, 'Foto: ' + x.replace(/^(stanza|luce|scena)_/, '').replace(/_/g, ' ') + (x.startsWith('luce_') ? ' (luce)' : ''), s.foto)));
    const d = el('details', { open: aperte.has(s.nome), ontoggle: () => { d.open ? aperte.add(s.nome) : aperte.delete(s.nome); } }, el('summary', { textContent: `${mie.length} dispositivi` }), el('div', { className: 'en' }, ...mie.map(rigaEntita)));
    return el('div', { className: 'st' + (s.attiva ? '' : ' no') }, im, el('div', { className: 'co' }, el('label', {}, el('input', { type: 'checkbox', checked: s.attiva, onchange: ev => { s.attiva = ev.target.checked; aggiorna(); } }), s.nome),
      el('div', { className: 't2', textContent: [contaTipo(mie, ['luce'], 'luce', 'luci'), contaTipo(mie, ['clima'], 'clima', 'clima'), contaTipo(mie, ['interruttore', 'delicato'], 'presa', 'prese'), contaTipo(mie, ['tapparella'], 'tapparella', 'tapparelle')].filter(Boolean).join(', ') || (mie.length ? 'solo sensori' : 'vuota: non comparirà') }), f, d));
  }));
  const fuori = mod.entita.filter(e => e.tipo && (!e.stanza || e.esclusa)); $('boxFuori').classList.toggle('hid', !fuori.length); $('tFuori').textContent = `${fuori.length} dispositivi senza stanza`; $('fuori').replaceChildren(...fuori.slice(0, 250).map(rigaEntita));
  $('ruoli').replaceChildren(...RUOLI.map(([k, t, d, filtro]) => { const s = el('select', { onchange: () => { mod.ruoli[k] = s.value; } }), l = mod.entita.filter(filtro).sort((a, b) => a.nome.localeCompare(b.nome)); if (mod.ruoli[k] && !l.some(e => e.id === mod.ruoli[k])) l.unshift(mod.entita.find(e => e.id === mod.ruoli[k]) || { id: mod.ruoli[k], nome: mod.ruoli[k] });
    s.append(opzione('', '— non ce l\'ho —', mod.ruoli[k]), ...l.map(e => opzione(e.id, `${e.nome}${e.stato && e.unita ? ` (${e.stato} ${e.unita})` : ''}`, mod.ruoli[k]))); return el('label', {}, t, el('small', { textContent: d }), s); }));
  for (const k of ['inverti_rete', 'inverti_batt']) { $(k).checked = !!mod.opzioni[k]; $(k).onchange = () => { mod.opzioni[k] = $(k).checked; }; }
  const sc = mod.entita.filter(e => ['scene', 'script'].includes(e.dom)); $('scene').replaceChildren(...(sc.length ? sc.map(e => el('label', {}, el('input', { type: 'checkbox', checked: mod.scene.includes(e.id), onchange: ev => { mod.scene = ev.target.checked ? [...mod.scene, e.id] : mod.scene.filter(i => i !== e.id); } }), ` ${e.nome}`)) : [el('span', { className: 't2', textContent: 'Non hai scene o script.' })]));
  $('titolo').value = mod.titolo; $('titolo').onchange = () => { mod.titolo = $('titolo').value.trim() || 'Casa'; };
  $('crea').textContent = !ha ? 'Prepara il codice della plancia' : esiste ? 'Aggiorna la plancia' : 'Crea la plancia';
  $('nota').textContent = !ha ? '' : esiste ? 'Sostituisce solo la plancia creata da questa pagina.' : 'Aggiunge una plancia nuova: quelle che hai restano come sono.';
}
const config = () => ({ ...costruisci(rifinisci(mod), PERCORSO), plancia_scelte: scriviTxt(mod) });

// ------------------------------------------------------------ creazione
async function crea() {
  const es = $('esito'); es.replaceChildren(); let c;
  try { c = config(); } catch (e) { console.error(e); avviso(es, `Non riesco a preparare la plancia (${e.message}). Segnala il problema su GitHub.`); return; }
  if (!ha) { mostraCodice(es, c); return; }
  $('crea').disabled = true;
  try {
    let nota = null; try { await risorsa(ha); } catch (e) { nota = e; }
    const vecchia = await salva(ha, { percorso: PERCORSO, titolo: mod.titolo, config: c }); esiste = true; aggiorna();
    const a = avviso(es, [el('b', { textContent: 'Fatto! La plancia è pronta. ' }), el('span', { textContent: `La trovi nel menu a sinistra con il nome "${mod.titolo}".` })], true);
    a.append(el('div', { className: 'riga' }, el('a', { className: 'bt pri', href: `/${PERCORSO}/home`, target: '_top', textContent: 'Apri la plancia' }), vecchia ? bottone('Scarica la versione di prima', () => scaricaFile('plancia_precedente.json', JSON.stringify(vecchia, null, 1), 'application/json')) : null));
    if (nota) avviso(es, [el('p', { textContent: 'Manca un ultimo passaggio, perché nella tua casa le risorse si scrivono a mano. Aggiungi queste righe sotto "lovelace: resources:" in configuration.yaml e riavvia:' }), ...[RISORSA, RISORSA_ENERGIA].map(u => el('code', { className: 'bl', textContent: `- url: ${u}   type: module` }))]);
  } catch (e) { console.error(e); avviso(es, `Home Assistant non ha accettato la richiesta: ${e.message}. Riprova, oppure usa il codice qui sotto.`); mostraCodice(es, c); }
  $('crea').disabled = false;
}
function mostraCodice(dove, c) {
  const testo = JSON.stringify(c, null, 1), t = el('textarea', { readOnly: true, value: testo, ariaLabel: 'Codice della plancia' });
  avviso(dove, [el('b', { textContent: 'Il codice è pronto. Come usarlo:' }), el('ol', {}, ...['Copia il codice.', 'In Home Assistant apri Impostazioni > Plance > Aggiungi plancia > Nuova plancia da zero. Come indirizzo scrivi plancia-casa.', 'Apri la plancia nuova, premi la matita, poi i tre puntini > Editor di configurazione testuale.', 'Cancella tutto, incolla e salva.', `In Impostazioni > Plance, tre puntini > Risorse, aggiungi ${RISORSA} come "Modulo JavaScript" (salta questo passo se hai già button-card).`, `Nello stesso punto aggiungi anche ${RISORSA_ENERGIA}, sempre come "Modulo JavaScript".`].map(x => el('li', { textContent: x }))), t,
    el('div', { className: 'riga' }, bottone('Copia il codice', async ev => { await copia(t); ev.target.textContent = 'Copiato'; }), bottone('Scarica il file', () => scaricaFile('plancia.json', testo, 'application/json')))], true);
}
async function copia(t) { t.focus(); t.select(); try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); } }

// ------------------------------------------------------------ entita.txt
function daTesto(testo) {
  const t = leggiTxt(testo);
  if (!t.entita.length) { alertPagina('In questo testo non ho trovato entità. Ogni riga deve iniziare con il suo nome, per esempio light.lampada'); return; }
  const nome = mod?.titolo; mod = applicaTxt(t, ha ? mod : null); mod.errori = t.errori; if (nome) mod.titolo = nome; aggiorna(); if (!ha) stato('', '', [], 'via'); $('lavoro').scrollIntoView({ behavior: 'smooth' });
}
function alertPagina(t) { const d = $('manuale'); d.open = true; d.querySelector('.av')?.remove(); avviso(d, t); }

// ------------------------------------------------------------ avvio
async function collega() {
  stato('Un momento…', 'Mi collego a Home Assistant.');
  try { entrata = await accesso(); } catch { entrata = null; }
  if (!entrata) { stato('Entra con il tuo account', 'Premi il pulsante: si apre la pagina di accesso di Home Assistant, poi torni qui da solo. Usa un account amministratore.', [bottone('Entra in Home Assistant', vaiAllAccesso, true)]); return; }
  try {
    ha = await apri(entrata.token); const d = await leggi(ha);
    if (!d.utente.is_admin) { ha.chiudi(); ha = null; stato('Serve un amministratore', 'Con questo utente non si possono creare plance. Esci, entra con l\'account amministratore e riapri questa pagina.'); return; }
    mod = riconosci(normalizza(d), { aree: d.aree, prefs: d.prefs }); esiste = d.plance.some(p => p.url_path === PERCORSO);
    if (esiste) { const v = await ha.chiama({ type: 'lovelace/config', url_path: PERCORSO, force: true }).catch(() => null); if (v?.title) mod.titolo = v.title; if (v?.plancia_scelte) { mod = applicaTxt(leggiTxt(v.plancia_scelte), mod, true); mod.mancanti = []; } }
    stato('', '', [], 'via'); aggiorna();
  } catch (e) { console.error(e); ha = null; stato('Non riesco a collegarmi', 'Controlla di aver aperto questa pagina dallo stesso indirizzo che usi per Home Assistant, poi riprova.', [bottone('Riprova', collega, true), bottone('Entra di nuovo', vaiAllAccesso)]); }
}
$('modello').value = MODELLO; $('copiaModello').onclick = async ev => { await copia($('modello')); ev.target.textContent = 'Copiato'; };
$('usa').onclick = () => daTesto($('incolla').value); $('carica').onclick = $('carica2').onclick = () => $('file').click();
$('file').onchange = async () => { const f = $('file').files[0]; if (f) daTesto(await f.text()); $('file').value = ''; };
$('crea').onclick = crea; $('scarica').onclick = () => scaricaFile('entita.txt', scriviTxt(rifinisci(mod)));
$('scaricaPlancia').onclick = () => scaricaFile('plancia.json', JSON.stringify(config(), null, 1), 'application/json');
$('aggiungi').onclick = () => { const n = $('nuova').value.trim(); if (n && !mod.stanze.some(s => s.nome === n)) { mod.stanze.push({ nome: n, ...datiStanza(n), attiva: true }); $('nuova').value = ''; aggiorna(); } };
addEventListener('pagehide', () => chiudi(entrata));
collega();
