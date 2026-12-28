// Collegamento a Home Assistant. Tutto resta fra questo browser e la tua casa: nessun dato va su Internet.
const B = location.origin, PAGINA = B + location.pathname;

async function token(corpo) {
  const r = await fetch(`${B}/auth/token`, { method: 'POST', body: new URLSearchParams(corpo) });
  if (!r.ok) throw new Error('accesso');
  return r.json();
}
/** Usa l'accesso gia' aperto in questo browser; se non c'e' restituisce null. */
export async function accesso() {
  const p = new URLSearchParams(location.search);
  if (p.get('code')) { // ritorno dalla pagina di accesso ufficiale
    const code = p.get('code'); history.replaceState(null, '', PAGINA);
    try { const t = await token({ grant_type: 'authorization_code', code, client_id: `${B}/` }); return { token: t.access_token, mio: t.refresh_token }; } catch { return null; }
  }
  try {
    const h = JSON.parse(localStorage.getItem('hassTokens') || 'null');
    if (h?.refresh_token) { const t = await token({ grant_type: 'refresh_token', refresh_token: h.refresh_token, client_id: h.clientId || `${B}/` }); return { token: t.access_token }; }
  } catch { /* si prosegue con l'accesso normale */ }
  return null;
}
export const vaiAllAccesso = () => { location.href = `${B}/auth/authorize?response_type=code&client_id=${encodeURIComponent(`${B}/`)}&redirect_uri=${encodeURIComponent(PAGINA)}`; };
/** Chiude l'accesso aperto apposta per l'installatore. */
export const chiudi = a => { if (a?.mio) navigator.sendBeacon(`${B}/auth/token`, new URLSearchParams({ action: 'revoke', token: a.mio })); };

export function apri(accessToken) {
  return new Promise((ok, no) => {
    const ws = new WebSocket(`${B.replace(/^http/, 'ws')}/api/websocket`), attesa = new Map(); let n = 0;
    const chiama = m => new Promise((r, x) => { const id = ++n; attesa.set(id, [r, x]); ws.send(JSON.stringify({ ...m, id })); });
    ws.onmessage = ev => {
      for (const m of [JSON.parse(ev.data)].flat()) {
        if (m.type === 'auth_required') ws.send(JSON.stringify({ type: 'auth', access_token: accessToken }));
        else if (m.type === 'auth_ok') ok({ chiama, versione: m.ha_version, chiudi: () => ws.close() });
        else if (m.type === 'auth_invalid') no(new Error('accesso'));
        else if (m.type === 'result') { const a = attesa.get(m.id); attesa.delete(m.id); m.success ? a?.[0](m.result) : a?.[1](Object.assign(new Error(m.error?.message || 'errore'), { codice: m.error?.code })); }
      }
    };
    ws.onerror = () => no(new Error('rete'));
    ws.onclose = () => { for (const [, x] of attesa.values()) x(new Error('collegamento chiuso')); };
  });
}

/** Legge (senza modificare nulla) quello che serve. */
export async function leggi(ha) {
  const o = m => ha.chiama(m).catch(() => null);
  const [utente, stati, aree, dispositivi, registro, prefs, plance, risorse] = await Promise.all([ha.chiama({ type: 'auth/current_user' }), ha.chiama({ type: 'get_states' }), o({ type: 'config/area_registry/list' }), o({ type: 'config/device_registry/list' }), o({ type: 'config/entity_registry/list' }), o({ type: 'energy/get_prefs' }), o({ type: 'lovelace/dashboards/list' }), o({ type: 'lovelace/resources' })]);
  return { utente, stati, aree: aree || [], dispositivi: dispositivi || [], registro: registro || [], prefs, plance: plance || [], risorse };
}

export const RISORSA = '/local/plancia/librerie/button-card.js?v=7.1.1', RISORSA_ENERGIA = '/local/plancia/librerie/energia-card.js?v=1';
/** Aggiunge la card dell'energia, e button-card solo se non c'e' gia' (per esempio da HACS). */
export async function risorsa(ha) {
  const l = await ha.chiama({ type: 'lovelace/resources' });
  if (!l.some(r => /button-card(\.min)?\.js/.test(r.url) && !/decluttering|paper/.test(r.url))) await ha.chiama({ type: 'lovelace/resources/create', res_type: 'module', url: RISORSA });
  const mia = l.find(r => r.url.startsWith('/local/plancia/librerie/energia-card.js'));
  if (!mia) await ha.chiama({ type: 'lovelace/resources/create', res_type: 'module', url: RISORSA_ENERGIA });
  else if (mia.url !== RISORSA_ENERGIA) await ha.chiama({ type: 'lovelace/resources/update', resource_id: mia.id, res_type: 'module', url: RISORSA_ENERGIA });
}
/** Salva la plancia: ne crea una nuova oppure aggiorna solo quella con lo stesso indirizzo. */
export async function salva(ha, { percorso, titolo, config }) {
  const l = await ha.chiama({ type: 'lovelace/dashboards/list' }); let vecchia = null;
  if (l.some(p => p.url_path === percorso)) vecchia = await ha.chiama({ type: 'lovelace/config', url_path: percorso, force: true }).catch(() => null);
  else await ha.chiama({ type: 'lovelace/dashboards/create', url_path: percorso, title: titolo, icon: 'mdi:home-heart', show_in_sidebar: true, require_admin: false, mode: 'storage' });
  await ha.chiama({ type: 'lovelace/config/save', url_path: percorso, config });
  return vecchia;
}
