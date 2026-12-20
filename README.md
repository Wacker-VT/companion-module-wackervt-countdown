# companion-module-wackervt-countdown

**Deutsch** · [English](#english)

Bitfocus-Companion-Modul **„Wacker-VT: Countdown Timer“** zur Fernsteuerung des Programms [WVT Countdown](https://github.com/Wacker-VT/wacker-vt-countdown), einer Redezeit- und Countdown-Anzeige für Veranstaltungen.

> **Hinweis:** Dieses Modul ist nicht im offiziellen Companion-Modulverzeichnis enthalten. Es wird als Paketdatei installiert (siehe unten).

## Installation

1. Das Modulpaket herunterladen (die Adresse bleibt bei neuen Versionen immer gleich):
   <https://github.com/Wacker-VT/companion-module-wackervt-countdown/releases/latest/download/companion-module-wackervt-countdown.tgz>
   Die Prüfsumme steht in `SHA256SUMS.txt` im selben Release.
2. In Companion unter **Modules** auf **Import module package** klicken und die `.tgz`-Datei wählen.
3. Unter **Connections** eine neue Verbindung anlegen und das Modul **„Wacker-VT: Countdown Timer“** wählen.
4. **IP-Adresse** des Computers eintragen, auf dem WVT Countdown läuft (`127.0.0.1`, wenn es auf dem Companion-Rechner läuft), und den **TCP-Port `61002`** (Standard).

WVT Countdown muss laufen; bei einer Windows-Firewall-Meldung den Netzwerkzugriff erlauben.

## Passende Version von WVT Countdown

| WVT Countdown | Funktioniert |
| ------------- | ------------ |
| jede Version | Grundsteuerung (Start, Pause, Reset, Anzeigemodus, Nachrichten) |
| ab 1.9.0 | Statusformat 3, Alarm, Stoppuhr, Zeitraffer, Zielzeit, Uhr-Einblendung, Presets des Programms |
| ab 1.10.0 | Text der aktuellen Nachricht (Variable `message_text`, Rückmeldung mit Text) |
| ab 1.11.1 | Variablen `shown…` (was die Ausgabe gerade zeigt) |
| ab 1.12.0 | `shown…` zeigt auch bei der analogen Uhr die Uhrzeit |

Empfohlen ist die jeweils aktuelle Version von WVT Countdown (ab 1.13.0 meldet das Programm seine Version als `WVT-COUNTDOWN <Version>`; das Modul zeigt sie in der Variable `app_version`). Das Modul benutzt nur TCP, der UDP-Broadcast des Programms wird nicht gebraucht.

## Funktionen

**Aktionen:** Start / Weiter, Pause, Pause umschalten, Reset (auf die letzte Dauer oder mit neuer Dauer), Zeit anpassen (± Minuten), Anzeigemodus (Timer, Uhr, Schwarz, Testbild), Uhr digital / analog, Uhr-Einblendung, dezente Nachricht, auffälliger Alarm, Nachricht löschen, Stoppuhr, Countdown auf Uhrzeit, Zeitraffer setzen / ändern, Preset des Programms laden, eigener Befehl.

**Rückmeldungen:** Farbe nach Zustand (läuft / Pause / gestoppt / abgelaufen), Zustand, Restzeit höchstens X, Zeit abgelaufen, Anzeigemodus, Uhrstil, Uhr-Einblendung, Nachricht sichtbar (optional mit genauem Text), Countdown oder Stoppuhr, Zeitraffer aktiv, verbunden.

**Variablen:** `time`, `time_short`, `hours`, `minutes`, `seconds`, `total_seconds`, `total_minutes`, `state`, `state_short`, `display`, `message_active`, `message_text`, `alert_active`, `clock_style`, `mode`, `overtime`, `timewarp`, `overlay`, `duration`, `target`, `sign`, `sign_plus`, `shown`, `shown_hours`, `shown_minutes`, `shown_seconds`, `shown_sign`, `shown_sign_plus`, `app_version`, `update_mode`, `connected`.

**Presets:** fertige Tasten für Zeitanzeige (mit Farbe nach Zustand), große Anzeige aus HH / MM / SS / Vorzeichen, Start / Pause / Reset, Dauern, Zeitanpassung, Anzeigemodi, Nachrichten, Zeitraffer.

Ausführliche Hilfe: [companion/HELP.md](./companion/HELP.md) (Englisch, erscheint auch in Companion).

## Lizenz und Haftung

**Lizenz:** Das Modul ist kostenlos. Der Quellcode steht unter der [MIT-Lizenz](LICENSE). Die Bezeichnungen „Wacker Veranstaltungstechnik“ und „WVT“, das WACKER-Logo und das Programm-Icon sind nicht Gegenstand der Lizenz. Lizenzen der verwendeten Fremdsoftware: [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).

**Haftung:** Die Software wird unentgeltlich und ohne Gewährleistung zur Verfügung gestellt; die Nutzung erfolgt auf eigene Verantwortung. Der Urheber haftet nur für Vorsatz und grobe Fahrlässigkeit. Unberührt bleibt die Haftung für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit sowie nach dem Produkthaftungsgesetz. Für den Einsatz bei Veranstaltungen wird empfohlen, die Software vorab zu testen und eine Rückfallebene vorzusehen. Ein Anspruch auf Support oder Updates besteht nicht.

Kontakt: Stefan Wacker, Wacker Veranstaltungstechnik, Dorsten, stefan@wacker-vt.de

---

## English

Bitfocus Companion module **"Wacker-VT: Countdown Timer"** to remote-control [WVT Countdown](https://github.com/Wacker-VT/wacker-vt-countdown), a speaker timer and countdown display for events.

> **Note:** This module is not part of the official Companion module directory. It is installed as a package file (see below).

## Installation

1. Download the module package (the address stays the same for every new version):
   <https://github.com/Wacker-VT/companion-module-wackervt-countdown/releases/latest/download/companion-module-wackervt-countdown.tgz>
   The checksum is in `SHA256SUMS.txt` in the same release.
2. In Companion, open **Modules**, click **Import module package** and choose the `.tgz` file.
3. Under **Connections**, add a connection and choose the module **"Wacker-VT: Countdown Timer"**.
4. Enter the **IP address** of the computer running WVT Countdown (`127.0.0.1` if it runs on the Companion computer) and the **TCP port `61002`** (default).

WVT Countdown must be running; if the Windows firewall asks, allow its network access.

## Matching version of WVT Countdown

| WVT Countdown | What works |
| ------------- | ---------- |
| any version | basic control (start, pause, reset, display mode, messages) |
| 1.9.0 or later | status format 3, alert, stopwatch, timewarp, target time, clock overlay, presets of the program |
| 1.10.0 or later | text of the current message (variable `message_text`, feedback with text) |
| 1.11.1 or later | `shown…` variables (what the output screen shows right now) |
| 1.12.0 or later | `shown…` also shows the time for the analog clock |

The current version of WVT Countdown is recommended (from 1.13.0 the program reports its version as `WVT-COUNTDOWN <version>`; the module shows it in the variable `app_version`). The module uses TCP only; the UDP broadcast of the program is not needed.

## Features

**Actions:** start / resume, pause, toggle pause, reset (to the last duration or with a new duration), adjust time (± minutes), display mode (timer, clock, black, test pattern), clock digital / analog, clock overlay, subtle message, prominent alert, clear message, stopwatch, count down to a time of day, set / change timewarp, load a preset of the program, raw command.

**Feedbacks:** colour by state (running / paused / stopped / expired), play state, remaining time at or below, time is up, display mode, clock style, clock overlay, message shown (optionally for an exact text), countdown or stopwatch, timewarp active, connected.

**Variables:** `time`, `time_short`, `hours`, `minutes`, `seconds`, `total_seconds`, `total_minutes`, `state`, `state_short`, `display`, `message_active`, `message_text`, `alert_active`, `clock_style`, `mode`, `overtime`, `timewarp`, `overlay`, `duration`, `target`, `sign`, `sign_plus`, `shown`, `shown_hours`, `shown_minutes`, `shown_seconds`, `shown_sign`, `shown_sign_plus`, `app_version`, `update_mode`, `connected`.

**Presets:** ready-made buttons for the time display (colour by state), a large display of separate HH / MM / SS / sign buttons, start / pause / reset, durations, time adjustment, display modes, messages, timewarp.

Detailed help: [companion/HELP.md](./companion/HELP.md) (also shown inside Companion).

## License and liability

**License:** The module is free of charge. The source code is licensed under the [MIT License](LICENSE). The names "Wacker Veranstaltungstechnik" and "WVT", the WACKER logo and the program icon are not covered by the license. Licenses of the third-party software used: [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).

**Disclaimer:** The software is provided free of charge and without warranty. Use is at your own risk. The author is liable only for intent and gross negligence; liability for injury to life, body or health and under product liability law remains unaffected. For use at events it is recommended to test the software beforehand and to have a fallback in place. There is no entitlement to support or updates.

Contact: Stefan Wacker, Wacker Veranstaltungstechnik, Dorsten, Germany, stefan@wacker-vt.de
