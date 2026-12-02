# Maytronics Dolphin

Steuern Sie Ihren Maytronics-Dolphin-Poolroboter (App MyDolphin Plus) von Gladys aus. Zugang: **Cloud**: Die Integration spricht mit dem Online-Dienst von Maytronics, es gibt keine lokale Verbindung.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **Maytronics Dolphin** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **E-Mail** und **Passwort** Ihres MyDolphin-Plus-Kontos;
- **Standard-Reinigungsmodus**, verwendet beim Einschalten des Roboters über Gladys;
- **Aktualisierungsintervall** in Sekunden (mindestens eine Minute).

Speichern: Die Integration meldet sich an, findet Ihren Roboter und zeigt den Verbindungsstatus. Die Taste **Verbindung testen** wiederholt dies und nennt das Problem.

**Konten mit Einmalcode.** Die App MyDolphin Plus kann sich mit einem Einmalcode (OTP) statt mit einem Passwort anmelden. Gladys braucht ein Passwort: Legen Sie es wie in der [Community-Integration für Home Assistant](https://github.com/sh00t2kill/dolphin-robot#readme) beschrieben an und verwenden Sie es hier.

## Verwendung

Gehen Sie zu **Integrationen → Maytronics Dolphin → Geräte** und fügen Sie den Roboter hinzu. Er bietet:

- **Reinigung**: Ein startet einen Zyklus im Standardmodus, Aus stoppt ihn;
- **Restzeit** in Minuten während der Reinigung;
- **Fehlercode** (0, wenn alles in Ordnung ist);
- **LED**: das Licht des Roboters;
- **WLAN-Signal**.

## Szenen und Dashboards

**Auslöser**: _Roboterzustand geändert_ (Filter auf den neuen Zustand), _Reinigung beendet_, _Roboterfehler_ (mit Fehlercode).

**Aktionen**: _Reinigungszyklus starten_ (Standard, schnell, nur Boden, Wasserlinie, Ultra), _Roboter stoppen_, _Roboter zum Rand bringen_ (Abholen), _Roboterstatus aktualisieren_ (liefert Zustand und Restminuten).

**Widget** _Poolroboter_: Zustand, Modus, Fehlercode und Restzeit, mit den Tasten Start, Stopp und Abholen.

## Grenzen

- Der Zustand wird per Abfrage gelesen: Er kann einige Minuten verspätet sein (siehe Aktualisierungsintervall).
- Das Protokoll der Maytronics-Cloud ist nicht öffentlich: Die Integration folgt dem von der Community entschlüsselten. Maytronics kann es jederzeit ändern.
- Ein Roboter pro Konto.
- Funktioniert weltweit, überall dort, wo die App MyDolphin Plus funktioniert.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-maytronics-dolphin/issues). Veröffentlichen Sie nie Ihr Passwort oder Logs, die es enthalten.
