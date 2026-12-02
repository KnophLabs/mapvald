# GPX Tracks

Mapvald handles GPX in both directions: **import** an existing track to view it,
and **record** a new one while you move.

## Importing a `.gpx`

Add a `.gpx` file the same way you add a PDF. Mapvald reads the track points,
computes bounds that contain them with a little padding, and displays the track.

Because a GPX file contains no map imagery, the track is drawn over the **online
base map** — so unlike a GeoPDF, a GPX-only map needs a connection to show
anything underneath the line. If the file contains no usable track points you
will get a _no track in GPX_ error.

## Recording a track

Track recording is available to everyone. To record:

1. **Turn GPS on first.** Recording refuses to start without it — you will see a
   _track needs GPS_ message.
2. Start recording. Mapvald appends your GPS positions to the track as you move.
3. Stop recording when you are done.

On stop, Mapvald **downloads the track as a `.gpx` file** to your device. The
filename is the active map's name plus the date, e.g.:

```text
Hardangervidda-2026-08-23.gpx
```

If fewer than two points were captured there is nothing meaningful to save, and
Mapvald tells you rather than writing an empty file.

> The recorded track is delivered as a **file download**, not saved back into
> your Mapvald map list. Re-import it if you want to view it in the app.

## Practical notes

- Recording depends on the browser continuing to receive GPS updates. On a
  phone, keep the app in the foreground and the screen from fully sleeping for a
  reliable trace.
- The track is held in memory while recording, so avoid reloading the page
  mid-recording.

## See also

- [[Using the Map]] · [[Uploading Maps]] · [[FAQ]]
