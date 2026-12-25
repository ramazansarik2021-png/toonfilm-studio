# ToonFilm Studio

Privates Projekt: Videos im Browser mit Kunstfiltern bearbeiten.

## Webseite starten
1. Oben auf **Code → Download ZIP** klicken und entpacken.
2. `index.html` per Doppelklick in Chrome oder Edge öffnen.
3. Video wählen, Stil und Regler einstellen, **Film umwandeln**, dann **Video speichern**.

Die Umwandlung läuft in Echtzeit. Den Tab dabei sichtbar lassen.
Nur Videos verwenden, die du bearbeiten darfst.

## Anime-KI (AnimeGANv3) auf dem eigenen PC
Die KI ist ein fremdes Projekt und **nicht** in die Webseite eingebaut:
https://github.com/TachibanaYoshino/AnimeGANv3

**Lizenz:** laut Projektseite nur für nicht-kommerzielle Nutzung frei. Vorher dort nachlesen.

1. Python und Git installieren.
2. In der Eingabeaufforderung:

       git clone https://github.com/TachibanaYoshino/AnimeGANv3
       cd AnimeGANv3
       pip install -r requirements.txt

3. Einen kurzen Testclip als `inputs/vid/1.mp4` ablegen (vorhandene Datei ggf. ersetzen).
4. Umwandeln:

       python tools/video2anime.py -i inputs/vid/1.mp4 -o output/results -m deploy/AnimeGANv3_Hayao_36.onnx

5. Das Ergebnis liegt in `output/results`.

Falls die Installation mit einer sehr neuen Python-Version scheitert, eine ältere Version probieren.

Falls der Ton fehlt, mit [FFmpeg](https://ffmpeg.org) wieder hinzufügen
(`ERGEBNIS.mp4` durch den echten Dateinamen ersetzen):

    ffmpeg -i output/results/ERGEBNIS.mp4 -i inputs/vid/1.mp4 -map 0:v -map 1:a? -c:v copy -shortest fertig.mp4

Diese Schritte stammen aus der Projektbeschreibung und wurden hier noch nicht getestet.
