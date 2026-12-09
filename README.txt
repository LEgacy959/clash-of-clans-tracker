FLAGGENFIEBER — DAS LÄNDER-QUIZ

Flaggenfieber ist ein deutschsprachiges Browser-Quiz mit React, TypeScript und
Tailwind CSS. Erkenne die Flaggen von 195 Ländern, sammle Punkte und übe deine
Fehler später erneut.

SPIELMODI
- Alle Flaggen sowie Europa, Asien, Afrika, Nordamerika, Südamerika und Ozeanien
- Endlos: Die Runde endet beim ersten Fehler; jede Flagge erscheint höchstens einmal
- Zeitmodus: In 60 Sekunden möglichst viele Flaggen erkennen
- 10 Fragen und ein täglich neu zusammengestelltes Quiz
- Lernmodus für zuvor falsch beantwortete Länder

ENTWICKLUNG UND BUILD
Voraussetzung: Node.js 20.19+ oder 22.12+.

1. npm install
2. npm run dev

Für einen Produktionsbuild npm run build ausführen. Die fertige Website wird in
dist/ erstellt und kann auf einem statischen Webhost veröffentlicht werden.

Ländernamen werden lokal aus den ISO-3166-1-Alpha-2-Ländercodes über die
Sprachfunktionen des Browsers erzeugt. Die Flaggenbilder kommen von FlagCDN
(https://flagcdn.com/); falls ein Bild nicht geladen werden kann, zeigt das Spiel
stattdessen das passende Flaggen-Emoji. Für Flaggenbilder wird eine
Internetverbindung benötigt.

PUNKTE UND FORTSCHRITT
Richtige Antworten bringen je nach Schwierigkeit 100, 150 oder 200 Punkte.
Aufeinanderfolgende Treffer geben zusätzliche Streak-Punkte. Fehler kosten
Punkte; im Endlosmodus beendet ein Fehler die Runde. Die Ergebnisübersicht zeigt
Punkte, Trefferquote, richtige Antworten, den besten Streak und die Bestleistung.

Sound, Animationen und Vier-Antworten-Auswahl lassen sich in den Einstellungen
umschalten. Fortschritt, persönliche Bestleistungen, entdeckte Länder und
Fehlversuche werden ausschließlich in localStorage dieses Browsers gespeichert.
Der Spielstand bleibt auf diesem Gerät und in diesem Browser; beim Löschen der
Website-Daten wird auch der Fortschritt entfernt.
