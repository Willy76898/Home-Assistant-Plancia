#!/bin/sh
# Installa o aggiorna la Plancia in Home Assistant.
# Copia soltanto la cartella "plancia" dentro "www": non tocca nient'altro.
set -eu

ARCHIVIO="https://github.com/Willy76898/Home-Assistant-Plancia/archive/refs/heads/main.tar.gz"

CONFIG=""
for c in "${1:-}" /homeassistant /config /root/config /root/homeassistant /home/homeassistant/.homeassistant; do
  if [ -n "$c" ] && [ -f "$c/configuration.yaml" ]; then CONFIG="$c"; break; fi
done
if [ -z "$CONFIG" ]; then
  echo "Non trovo la cartella di Home Assistant (quella con configuration.yaml)."
  echo "Indicala alla fine del comando, per esempio:  sh installa.sh /percorso/della/cartella"
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Scarico la plancia..."
if command -v curl >/dev/null 2>&1; then curl -fsSL "$ARCHIVIO" -o "$TMP/plancia.tar.gz"
else wget -qO "$TMP/plancia.tar.gz" "$ARCHIVIO"; fi
tar -xzf "$TMP/plancia.tar.gz" -C "$TMP"

NUOVA=""
for d in "$TMP"/*/plancia; do if [ -f "$d/index.html" ]; then NUOVA="$d"; fi; done
if [ -z "$NUOVA" ]; then echo "Il file scaricato non e' completo. Riprova fra poco."; exit 1; fi

RIAVVIO=no
if [ ! -d "$CONFIG/www" ]; then mkdir "$CONFIG/www"; RIAVVIO=si; fi

# Prima copio di fianco, poi scambio: se qualcosa va storto la versione di prima resta al suo posto.
rm -rf "$CONFIG/www/.plancia_nuova"
cp -R "$NUOVA" "$CONFIG/www/.plancia_nuova"
rm -rf "$CONFIG/www/plancia"
mv "$CONFIG/www/.plancia_nuova" "$CONFIG/www/plancia"

echo ""
echo "Fatto!"
if [ "$RIAVVIO" = si ]; then
  echo "1. Riavvia Home Assistant (serve solo questa volta)."
  echo "2. Poi apri questa pagina nel browser:"
else
  echo "Ora apri questa pagina nel browser:"
fi
echo ""
echo "   http://homeassistant.local:8123/local/plancia/index.html?nuovo"
echo ""
echo "Se di solito usi un altro indirizzo, tieni il tuo e aggiungi /local/plancia/index.html"
