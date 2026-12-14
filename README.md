# Port digital twins and the value of spatial information

[View the slides in Spanish](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/) · [Explore the Vigo eclipse in 3D](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/eclipse.html)

**Raúl Martínez Fernández · Esri España**  
Presented at the [22nd ATPYC Technical Conference for Young Professionals](https://atpyc.com/eventos/xxii-jornadas-tecnicas-de-jovenes-profesionales-de-la-atpyc/), hosted by the Port Authority of Vigo on 11–12 June 2026.

## What the slides demonstrate

Where can a ship berth, and how will that choice affect work on the quay? The slides show how port teams can answer questions like this by bringing vessel movements, infrastructure and environmental conditions together on a map. The examples connect day-to-day operations with longer-term decisions, such as where sediment may accumulate and when to plan dredging.

## Where could people see the 2026 solar eclipse in Vigo?

[**Watch the 72-second walkthrough**](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/media/Vigo-eclipse.mp4) · [Download English subtitles](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/media/Vigo-eclipse.srt)

[![Street-level view of green and red observation points in Vigo](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/media/Vigo-eclipse.jpg)](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/media/Vigo-eclipse.mp4)

The video follows the three bookmarks and pans across the street and waterfront. Green dots mark clear sightlines to the Sun. Red dots mark blocked views. The walkthrough includes English narration and on-screen captions.

We built a 3D digital twin of Vigo to compare viewing locations for the **12 August 2026 solar eclipse**. At the local maximum, the Sun was just 12° above the horizon at an azimuth of 279°. A building or a ridge to the west could block the view even when a nearby street had a clear sightline.

[Open the eclipse viewer](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/eclipse.html), choose a saved viewpoint in **Marcadores de escena** (scene bookmarks), then select **Eclipsar el Sol** (show the eclipse). Compare the street and waterfront views. The observation layer distinguishes locations with a clear line of sight from those where the model predicts an obstruction.

The simulation shows one instant, 20:30:10 local time, with approximately 99.1% of the solar disk covered. It evaluates geometry at that moment. It does not account for cloud cover or rank sites by accessibility.

## Presentation guide

| Slides | Topic |
| --- | --- |
| [1–5](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/#1) | What a geospatial digital twin represents and how it evolves |
| [6–12](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/#6) | Port operations, vessel tracking and connected equipment |
| [13–15](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/#13) | Weather, tides, nautical charts and sediment forecasts |
| [16–24](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/#16) | AI agents, map queries and environmental indicators |
| [25–30](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/#25) | Comparing eclipse sightlines across Vigo |

The slides, videos and web interfaces are in Spanish. Use the arrow keys or swipe to navigate. Press **I** for the slide index and **F** for full screen. Slide 15 has separate videos for bathymetry and indicators. The six references appear at the bottom of the [home page](https://raulmf.github.io/port-digital-twin-vigo-eclipse-2026-public/).

## Run locally

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000/). The eclipse viewer requires WebGL 2 and internet access to ArcGIS Online.

GitHub Pages publishes the root of `main`. The presentation uses `index.html`, `ponencia.css`, `app.js`, [30 slide images](slides/) and [22 video clips](media/). The eclipse viewer uses `eclipse.html`, `main.js` and `style.css` to project the Sun and Moon over the 3D scene using SVG.
