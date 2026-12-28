# Plancia per Home Assistant che si configura da sola

Una plancia in italiano, con foto e animazioni, che **legge i dispositivi di casa tua e si costruisce da sola**.
Non devi scrivere codice: la copi, apri una pagina, premi un pulsante.

![La Home della plancia](immagini/home.jpg)

*Le immagini di questa guida mostrano una casa inventata.*

---

## Cosa fa

- **Home** con ora, meteo, avvisi, la scheda animata dell'energia, antifurto, persone, scenari e una scheda per ogni stanza
- **Scheda dell'energia** con quattro pagine: *Riepilogo* con carica della batteria, produzione, consumi e rete, *Panoramica* con il percorso della corrente, *Livelli* della batteria e *Notifiche*. La casetta in alto riporta sempre al Riepilogo
- Pagina **Energia** con i valori di adesso e di oggi e i grafici delle ultime 24 ore
- Pagine per **Luci, Clima, Prese, Sicurezza, Musica e TV, Sistema**
- Una **pagina per ogni stanza**, con i comandi e i grafici
- Funziona su computer, tablet e telefono
- **Quello che non hai non compare**: senza fotovoltaico niente scheda dell'energia, senza batteria niente pagina Livelli

![Il percorso della corrente](immagini/panoramica.jpg)

| Di notte | Sul telefono |
|---|---|
| ![Di notte](immagini/notte.jpg) | <img src="immagini/telefono.jpg" alt="Sul telefono" width="300"> |

---

## Prima di iniziare

Ti servono solo:

1. Home Assistant già funzionante, con i tuoi dispositivi collegati
2. un account **amministratore** (di solito è quello che usi già)
3. circa 10 minuti

**Consiglio:** se in Home Assistant hai già assegnato i dispositivi alle stanze (*Impostazioni > Aree*), la plancia verrà subito ordinata. Se non l'hai fatto, funziona lo stesso: provo a capire la stanza dal nome del dispositivo, e puoi correggere con un clic.

> **Le plance che hai già non vengono toccate.** Ne viene aggiunta una nuova, che puoi eliminare quando vuoi.

---

## Installazione

Sono tre passi. Per il primo scegli **un solo modo**: A è il più veloce, B non usa comandi.

### Passo 1, modo A: con un comando

1. In Home Assistant apri **Impostazioni > App** (nelle versioni meno recenti si chiama **Componenti aggiuntivi**).
2. Cerca **Terminal & SSH**, installalo e avvialo.
3. Premi **Apri interfaccia web**: compare una finestra nera. È normale.
4. Copia questa riga, incollala nella finestra nera e premi **Invio**:

```sh
curl -fsSL https://raw.githubusercontent.com/Willy76898/Home-Assistant-Plancia/main/installa.sh | sh
```

5. Aspetta la scritta **Fatto!**

Per incollare nella finestra nera di solito si usa **Ctrl + Maiusc + V**, oppure il tasto destro del mouse.

### Passo 1, modo B: copiando la cartella

1. In questa pagina premi il pulsante verde **Code**, poi **Download ZIP**.
2. Apri il file scaricato ed **estrai tutto**.
3. Dentro trovi una cartella che si chiama **plancia**: è quella che serve.
4. Copiala nella cartella **www** di Home Assistant. Il modo più semplice da Windows è l'app **Samba share**:
   - installala da *Impostazioni > App*, scegli un nome utente e una password nella sua configurazione, avviala
   - in Esplora file scrivi `\\homeassistant.local` nella barra in alto e premi Invio
   - apri la cartella **config**
   - se non c'è una cartella **www**, creala
   - trascina **plancia** dentro **www**

Alla fine deve risultare così:

```
config
└── www
    └── plancia
        ├── index.html
        ├── foto
        ├── js
        └── librerie
```

### Passo 2: riavvia, solo se la cartella `www` non c'era

Vai in **Impostazioni > Sistema**, premi il simbolo di accensione in alto a destra e scegli **Riavvia Home Assistant**.
Se la cartella `www` esisteva già, salta questo passo.

### Passo 3: apri la pagina e premi il pulsante

1. Nel browser dove usi Home Assistant apri questo indirizzo:

   **http://homeassistant.local:8123/local/plancia/index.html**

   Se di solito usi un altro indirizzo, per esempio `http://192.168.1.50:8123`, tieni il tuo e aggiungi in fondo `/local/plancia/index.html`.

2. Se te lo chiede, entra con il tuo solito account.
3. Controlla il riepilogo e premi **Crea la plancia**.
4. Premi **Apri la plancia**. Da ora la trovi sempre nel menu a sinistra.

![La pagina di installazione](immagini/installatore.jpg)

**Finito.** Se al primo avvio vedi riquadri con scritto "Errore di configurazione", ricarica la pagina con **Ctrl + F5**. Sul telefono chiudi e riapri l'app.

---

## Cambiare qualcosa

Riapri la stessa pagina del passo 3: ricorda le tue scelte. Modifica e premi **Aggiorna la plancia**.

| Voglio... | Dove |
|---|---|
| togliere una stanza | *Stanze*, togli la spunta |
| cambiare la foto di una stanza | *Stanze*, menu "Foto" |
| spostare un dispositivo in un'altra stanza | *Stanze*, apri i dispositivi e scegli la stanza |
| nascondere un dispositivo | come sopra, scegli "Non mostrare mai" |
| scegliere i sensori del fotovoltaico, del contatore, dell'auto | *Energia, meteo, antifurto e auto* |
| scegliere gli scenari della Home | *Scenari da mettere nella Home* |
| cambiare il nome della plancia | *Nome della plancia*, prima di crearla |

> **Attenzione:** se modifichi la plancia a mano con la matita di Home Assistant e poi premi *Aggiorna la plancia*, le modifiche fatte a mano si perdono. La pagina ti offre comunque di scaricare la versione di prima.

![La pagina Clima](immagini/clima.jpg)

![La pagina di una stanza](immagini/stanza.jpg)

---

## Il file `entita.txt` (facoltativo)

Se preferisci, puoi preparare la plancia con un file di testo da aprire con il Blocco note.
Nella pagina di installazione apri *Nome della plancia e file entita.txt* e premi **Scarica entita.txt**: ricevi l'elenco già compilato. Correggilo, salvalo e premi **Carica entita.txt**.

È fatto così:

```
[Soggiorno]
foto = stanza_salotto
light.lampada | Lampada
climate.termostato | Termostato

[Cucina]
light.cucina | Luce cucina

[Ruoli]
fv = sensor.fotovoltaico_potenza
casa = sensor.consumo_casa
```

- tra parentesi quadre c'è il nome della stanza
- ogni riga è un dispositivo: il suo nome in Home Assistant, una barra `|`, il nome che vuoi leggere
- per togliere un dispositivo cancella la riga

Un esempio completo è in [esempi/entita.txt](esempi/entita.txt).

---

## Se qualcosa non va

**La pagina dice "404: Not Found"**
La cartella non è al posto giusto, oppure Home Assistant non è stato riavviato dopo aver creato `www`. Controlla che esista `config/www/plancia/index.html`. Un errore comune è avere `plancia` dentro un'altra `plancia`.

**"Serve un amministratore"**
Stai usando un account normale. Entra con quello amministratore.

**"Non riesco a collegarmi"**
Apri la pagina dallo stesso indirizzo che usi per Home Assistant, nello stesso browser.

**I riquadri mostrano "Custom element doesn't exist: button-card"**
Ricarica con **Ctrl + F5**. Se resta, vai in *Impostazioni > Plance*, tre puntini in alto a destra, *Risorse*, e controlla che ci sia `/local/plancia/librerie/button-card.js?v=7.1.1` come *Modulo JavaScript*.

**Al posto della scheda dell'energia compare "Custom element doesn't exist: plancia-energia-card"**
Stessa soluzione: la risorsa da controllare è `/local/plancia/librerie/energia-card.js?v=1`.

**I grafici a barre della scheda dell'energia sono vuoti**
Usano le statistiche di Home Assistant: servono sensori con *state_class* e qualche ora di dati.

**Il fotovoltaico, il consumo o la rete mostrano numeri sbagliati**
La scelta dei sensori è automatica e può sbagliare. Correggila in *Energia, meteo, antifurto e auto*. Se rete o batteria vanno al contrario, spunta la casella che inverte il segno.

**Manca un dispositivo**
Nella pagina di installazione apri *Stanze* e guarda in fondo, tra i *dispositivi senza stanza*.

**La pagina non riesce proprio a collegarsi**
In fondo c'è *Non riesci a collegarti? Fai con il file di testo*: segui i passi e ottieni il codice da incollare a mano.

---

## Aggiornare

Ripeti il passo 1, poi apri la pagina del passo 3 aggiungendo `?nuovo` in fondo all'indirizzo e premi **Aggiorna la plancia**. Le tue scelte restano.

## Togliere tutto

1. *Impostazioni > Plance*: elimina la plancia creata.
2. Nella stessa pagina, tre puntini, *Risorse*: elimina `/local/plancia/librerie/button-card.js`, se c'è e se non la usi in altre plance, e `/local/plancia/librerie/energia-card.js`.
3. Cancella la cartella `config/www/plancia`.

---

## Privacy e sicurezza

- La pagina parla **solo con il tuo Home Assistant**: nessun dato esce da casa tua.
- Prima che tu prema il pulsante legge soltanto. Quando lo premi aggiunge la plancia, la risorsa `energia-card` e, se manca, la risorsa `button-card`.
- Cancelli, serrature e prese delicate, come quella del frigorifero, si comandano **tenendo premuto**, per evitare tocchi per sbaglio. Gli scenari chiedono conferma.
- Se scarichi il tuo `entita.txt`, contiene i nomi dei tuoi dispositivi: pensaci prima di pubblicarlo.

## Per i curiosi

Niente programmi da compilare: è una pagina web con quattro moduli JavaScript in [plancia/js](plancia/js). La plancia usa le schede normali di Home Assistant più [button-card](https://github.com/custom-cards/button-card), e una scheda dell'energia scritta per questo progetto, [energia-card.js](plancia/librerie/energia-card.js): sono già incluse. Se hai già button-card da HACS viene usata la tua.

Provata con l'interfaccia di Home Assistant 2026.12.

## Licenza

[MIT](LICENSE): puoi usarla, modificarla e condividerla liberamente, lasciando il nome dell'autore. Crediti in [LICENZE.md](LICENZE.md).
