require([
  "esri/WebScene",
  "esri/views/SceneView",
  "esri/geometry/Point",
  "esri/layers/SceneLayer",
  "esri/config",
  "esri/widgets/Zoom",
  "esri/widgets/Home",
  "esri/widgets/Compass",
  "esri/widgets/NavigationToggle",
  "esri/widgets/Fullscreen",
  "esri/widgets/ScaleBar",
  "esri/widgets/Legend",
  "esri/widgets/BasemapGallery",
  "esri/widgets/Expand"
], (
  WebScene,
  SceneView,
  Point,
  SceneLayer,
  esriConfig,
  Zoom,
  Home,
  Compass,
  NavigationToggle,
  Fullscreen,
  ScaleBar,
  Legend,
  BasemapGallery,
  Expand
) => {
  esriConfig.portalUrl = "https://www.arcgis.com";

  const webscene = new WebScene({
    portalItem: {
      id: "792255e99a4949dcb2ea3ac3b1400db9"
    }
  });

  const view = new SceneView({
    container: "viewDiv",
    map: webscene,
    qualityProfile: "high"
  });

  // Datos para Vigo contrastados con el visor/tablas del IGN:
  // maximo 20:30:10 hora oficial, magnitud 0,99, altura 12 grados,
  // azimut 279 grados. Para la representacion visual usamos el porcentaje de
  // disco cubierto, aproximadamente 99,1%.
  const obscuration = 0.991;
  const sunAzimuth = 279;
  const sunElevation = 12;
  const skyProjectionDistance = 100000;
  const moonScale = 1;
  const observerHeightMeters = 1.7;
  const observationLayerUrl =
    "https://tiles.arcgis.com/tiles/CQghJ1IcnV6WlQrf/arcgis/rest/services/Puntos_Observacion_Eclipse/SceneServer";
  const buildingsLayerUrl =
    "https://services9.arcgis.com/ss3qikvq575kYKRJ/arcgis/rest/services/Edificios_3D_de_Vigo_en_vectorial/SceneServer";
  const moonDisc = document.getElementById("moonDisc");
  const eclipseOverlay = document.getElementById("eclipseOverlay");
  const eclipseDimming = document.getElementById("eclipseDimming");
  const obscurationValue = document.getElementById("obscurationValue");
  let occlusionTestId = 0;
  let eclipseLightingEnabled = false;

  obscurationValue.textContent = `${(obscuration * 100).toFixed(1)}%`;

  // Representación visual simple del eclipse:
  // - No se crea ninguna geometría, Graphic, FeatureLayer ni punto 3D.
  // - El eclipse vive en una capa HTML/SVG superpuesta al SceneView.
  // - El SVG dibuja el disco solar, su halo y la silueta lunar.
  // - Al posicionarse desde una direccion celeste proyectada con view.toScreen(),
  //   no introduce paralaje al rotar, navegar, hacer zoom o volar sobre edificios.
  //
  // Para modificar la magnitud visual basta con cambiar `obscuration`.
  // Un valor cercano a 1 desplaza el centro lunar muy poco respecto al Sol,
  // dejando visible sólo un arco luminoso.

  function updateEclipseLightingEffect() {
    const strength = eclipseLightingEnabled
      ? Math.min(1, Math.max(0, obscuration))
      : 0;
    const dimOpacity = 0.74 * strength;
    const brightness = 1 - 0.38 * strength;
    const saturation = 1 - 0.4 * strength;
    const contrast = 1 - 0.14 * strength;

    document.documentElement.style.setProperty("--eclipse-dim-opacity", dimOpacity.toFixed(3));
    document.documentElement.style.setProperty("--scene-brightness", brightness.toFixed(3));
    document.documentElement.style.setProperty("--scene-saturation", saturation.toFixed(3));
    document.documentElement.style.setProperty("--scene-contrast", contrast.toFixed(3));
    eclipseDimming.hidden = !eclipseLightingEnabled;
  }

  function updateMoonDisc() {
    const sunRadius = 54 * moonScale;
    const maxOffset = sunRadius * 1.55;
    const offset = (1 - obscuration) * maxOffset;

    moonDisc.setAttribute("r", String(sunRadius));
    moonDisc.setAttribute("cx", String(110 - offset));
    moonDisc.setAttribute("cy", "110");
    moonDisc.style.opacity = eclipseLightingEnabled ? "1" : "0";
  }

  function toRadians(degrees) {
    return (degrees * Math.PI) / 180;
  }

  // Crea un punto virtual muy lejano en la direccion del Sol.
  //
  // Este punto NO se agrega al mapa y NO es una entidad grafica. Solo se usa
  // como entrada para view.toScreen(), de forma que ArcGIS haga la proyeccion
  // con la misma camara, FOV y transformaciones internas que usa para renderizar
  // la escena. Al recalcularlo desde la posicion actual de la camara, representa
  // una direccion celeste y no un objeto fijo en Vigo.
  function createDistantSunPoint(camera) {
    const origin = camera.position;

    if (!origin) {
      return null;
    }

    const earthRadius = 6378137;
    const azimuth = toRadians(sunAzimuth);
    const elevation = toRadians(sunElevation);
    const latitude = toRadians(origin.latitude);
    const longitude = toRadians(origin.longitude);
    const horizontalDistance = skyProjectionDistance * Math.cos(elevation);
    const angularDistance = horizontalDistance / earthRadius;

    const targetLatitude = Math.asin(
      Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(azimuth)
    );

    const targetLongitude =
      longitude +
      Math.atan2(
        Math.sin(azimuth) * Math.sin(angularDistance) * Math.cos(latitude),
        Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(targetLatitude)
      );

    return new Point({
      longitude: (targetLongitude * 180) / Math.PI,
      latitude: (targetLatitude * 180) / Math.PI,
      z: (origin.z || 0) + skyProjectionDistance * Math.sin(elevation),
      spatialReference: {
        wkid: 4326
      }
    });
  }

  // Proyecta la direccion celeste al plano de pantalla.
  //
  // El Sol no se coloca como coordenada geografica. Se modela como un vector
  // local Este/Norte/Arriba calculado desde azimut y elevacion:
  //   azimut 0 = norte, 90 = este, 279 = oeste
  //   elevacion 0 = horizonte, 12 = doce grados sobre el horizonte
  //
  // Ese vector se compara con los ejes de la camara. Como la posicion sale de
  // una direccion angular y no de un punto del mapa, el tamano aparente no
  // cambia con el zoom ni aparece paralaje al desplazarse sobre Vigo.
  function updateEclipsePosition() {
    const camera = view.camera;

    if (!camera || !view.width || !view.height) {
      return;
    }

    const sunPoint = createDistantSunPoint(camera);
    const screenPoint = sunPoint && view.toScreen(sunPoint);

    if (!screenPoint) {
      eclipseOverlay.style.opacity = "0";
      return;
    }

    const screenX = screenPoint.x;
    const screenY = screenPoint.y;
    const margin = 80;

    eclipseOverlay.style.left = `${screenX}px`;
    eclipseOverlay.style.top = `${screenY}px`;
    document.documentElement.style.setProperty("--sun-screen-x", `${screenX}px`);
    document.documentElement.style.setProperty("--sun-screen-y", `${screenY}px`);

    const isInsideView =
      screenX > -margin &&
      screenX < view.width + margin &&
      screenY > -margin &&
      screenY < view.height + margin;

    if (!isInsideView) {
      eclipseOverlay.style.opacity = "0";
      return;
    }

    updateEclipseOcclusion(screenX, screenY);
  }

  // El overlay HTML no participa en el depth buffer de ArcGIS. Por eso, si un
  // edificio ocupa visualmente el mismo pixel, el SVG seguiria apareciendo por
  // encima. Para imitar el comportamiento del Sol nativo hacemos un hitTest en
  // el pixel proyectado del eclipse:
  //   - si ArcGIS no devuelve geometria, ese pixel es cielo y mostramos el Sol;
  //   - si devuelve terreno, edificio u otra geometria renderizada, lo ocultamos.
  function updateEclipseOcclusion(screenX, screenY) {
    const testId = ++occlusionTestId;

    view
      .hitTest({
        x: screenX,
        y: screenY
      })
      .then((response) => {
        if (testId !== occlusionTestId) {
          return;
        }

        const isOccluded = response.results.some((result) => {
          const graphic = result.graphic;
          const layer = graphic && graphic.layer;

          // Los popups, labels y manejadores de UI no nos interesan. Si hay un
          // resultado con geometria/capa de mapa, asumimos que tapa la linea de
          // vision hacia el cielo en ese pixel.
          return Boolean(result.mapPoint || layer);
        });

        eclipseOverlay.style.opacity = isOccluded ? "0" : "1";
      })
      .catch(() => {
        if (testId === occlusionTestId) {
          eclipseOverlay.style.opacity = "1";
        }
      });
  }

  updateMoonDisc();
  updateEclipseLightingEffect();


  function getSlideTitle(slide, index) {
    return (slide.title && (slide.title.text || slide.title)) || `Slide ${index + 1}`;
  }

  function findSlideByTitle(title) {
    const slides = webscene.presentation && webscene.presentation.slides;
    const normalizedTarget = normalizeSlideTitle(title);

    if (!slides) {
      return null;
    }

    return slides.find((slide, index) => {
      return normalizeSlideTitle(getSlideTitle(slide, index)) === normalizedTarget;
    });
  }

  function goToInitialVigoView() {
    const vigoSlide = findSlideByTitle("Vigo");

    if (vigoSlide) {
      return vigoSlide.applyTo(view);
    }

    const initialOverviewTarget = new Point({
      longitude: -8.733,
      latitude: 42.232,
      z: 0,
      spatialReference: {
        wkid: 4326
      }
    });

    return view.goTo(
      {
        target: initialOverviewTarget,
        heading: 286,
        tilt: 68,
        scale: 36000
      },
      { animate: false }
    );
  }
  view.when(() => {
    goToInitialVigoView().then(() => {
      enforceSceneContent({ observationVisible: false });
      suppressNativeSun();
      updateEclipsePosition();
    });

    view.watch("camera", updateEclipsePosition);
    view.watch("viewpoint", updateEclipsePosition);
    view.watch("size", updateEclipsePosition);
    updateEclipsePosition();
    addSceneWidgets();
  });



  function suppressNativeSun() {
    view.environment.lighting = {
      type: "virtual",
      directShadowsEnabled: false
    };
  }
  function enforceSceneContent(options = {}) {
    suppressNativeSun();
    addBuildingsLayer();

    const observationLayer = styleObservationLayer();

    if (typeof options.observationVisible === "boolean") {
      observationLayer.visible = options.observationVisible;
    }
  }

  function findLayerByUrl(url) {
    const normalizedUrl = url.replace(/\/$/, "").toLowerCase();

    return webscene.allLayers.find((layer) => {
      return (
        layer.url &&
        layer.url.replace(/\/$/, "").toLowerCase().startsWith(normalizedUrl)
      );
    });
  }

  function addBuildingsLayer() {
    let buildingsLayer = findLayerByUrl(buildingsLayerUrl);

    if (!buildingsLayer) {
      buildingsLayer = new SceneLayer({
        url: buildingsLayerUrl,
        title: "Edificios 3D de Vigo"
      });
      webscene.add(buildingsLayer);
    }

    buildingsLayer.title = "Edificios 3D de Vigo";
    buildingsLayer.visible = true;
    buildingsLayer.opacity = 1;
    buildingsLayer.popupEnabled = false;
  }
  function createObservationSymbol(color, options = {}) {
    return {
      type: "point-3d",
      symbolLayers: [
        {
          type: "icon",
          resource: {
            primitive: "circle"
          },
          size: options.size || 9,
          material: {
            color
          },
          outline: {
            color: options.outlineColor || [255, 255, 255, 0.92],
            size: options.outlineSize || 1.4
          }
        }
      ],
      verticalOffset: {
        worldLength: observerHeightMeters,
        screenLength: 14,
        minWorldLength: observerHeightMeters,
        maxWorldLength: observerHeightMeters
      },
      callout: {
        type: "line",
        color: [255, 255, 255, 0.62],
        size: 0.45,
        border: {
          color: [31, 41, 55, 0.32]
        }
      }
    };
  }

  function createObservationRenderer() {
    const highlighted = eclipseLightingEnabled;
    const visibleSymbolOptions = highlighted
      ? {
          size: 13,
          outlineSize: 2.6,
          outlineColor: [255, 255, 255, 1]
        }
      : {};
    const hiddenSymbolOptions = highlighted
      ? {
          outlineSize: 2,
          outlineColor: [255, 255, 255, 1]
        }
      : {};

    return {
      type: "unique-value",
      field: "VISIBLE",
      defaultSymbol: createObservationSymbol(
        [148, 163, 184, highlighted ? 1 : 0.78],
        hiddenSymbolOptions
      ),
      defaultLabel: "Sin clasificar",
      uniqueValueInfos: [
        {
          value: 1,
          label: "Visible",
          symbol: createObservationSymbol(
            highlighted ? [26, 255, 88, 1] : [34, 197, 94, 0.92],
            visibleSymbolOptions
          )
        },
        {
          value: 0,
          label: "No visible",
          symbol: createObservationSymbol(
            highlighted ? [255, 72, 66, 1] : [239, 68, 68, 0.9],
            hiddenSymbolOptions
          )
        }
      ]
    };
  }

  function styleObservationLayer() {
    let observationLayer = findLayerByUrl(observationLayerUrl);

    if (!observationLayer) {
      observationLayer = new SceneLayer({
        url: observationLayerUrl,
        title: "Puntos de observación del eclipse",
        elevationInfo: {
          mode: "relative-to-ground"
        }
      });
      webscene.add(observationLayer);
    }

    observationLayer.title = "Visibilidad del eclipse";
    observationLayer.renderer = createObservationRenderer();
    observationLayer.popupTemplate = {
      title: "Punto de observación {pointid}",
      content: [
        {
          type: "fields",
          fieldInfos: [
            {
              fieldName: "VISIBLE",
              label: "Visibilidad"
            },
            {
              fieldName: "Altura",
              label: "Altura"
            }
          ]
        }
      ]
    };

    return observationLayer;
  }


  function createLightingToggleButton() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "esri-widget esri-widget--button eclipse-lighting-button";
    button.title = "Eclipsar el Sol";
    button.setAttribute("aria-label", "Eclipsar el Sol");
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M12 2.5a9.5 9.5 0 1 0 8.1 14.46 7.15 7.15 0 0 1-8.54-8.54A9.47 9.47 0 0 0 12 2.5Zm0 2.05c-.17 0-.35 0-.52.02a9.15 9.15 0 0 0 7.95 7.95A7.5 7.5 0 1 1 12 4.55Z"
        />
      </svg>
    `;

    button.addEventListener("click", () => {
      eclipseLightingEnabled = !eclipseLightingEnabled;
      button.classList.toggle("is-active", eclipseLightingEnabled);
      button.setAttribute("aria-pressed", String(eclipseLightingEnabled));
      button.title = eclipseLightingEnabled
        ? "Desactivar eclipse"
        : "Eclipsar el Sol";
      updateMoonDisc();
      updateEclipseLightingEffect();
      styleObservationLayer();
    });

    return button;
  }
  function addSceneWidgets() {
    view.ui.remove(["zoom", "navigation-toggle", "compass"]);

    const zoom = new Zoom({ view });
    const home = new Home({ view });
    const compass = new Compass({ view });
    const navigationToggle = new NavigationToggle({ view });
    const fullscreen = new Fullscreen({ view });
    const scaleBar = new ScaleBar({
      view,
      unit: "metric"
    });

    const slidesPanel = createSlidesPanel();

    const legend = new Legend({ view });
    const basemapGallery = new BasemapGallery({ view });
    const lightingToggleButton = createLightingToggleButton();

    view.ui.add([zoom, home, navigationToggle, compass], "top-left");
    view.ui.add([fullscreen, lightingToggleButton], "top-right");
    view.ui.add(scaleBar, "bottom-left");

    view.ui.add(
      [
        new Expand({
          view,
          content: slidesPanel,
          expandIcon: "bookmark",
          expandTooltip: "Slides y marcadores de la escena",
          group: "top-right"
        }),
        new Expand({
          view,
          content: basemapGallery,
          expandIcon: "basemap",
          expandTooltip: "Mapa base",
          group: "top-right"
        }),
        new Expand({
          view,
          content: legend,
          expandIcon: "legend",
          expandTooltip: "Leyenda",
          group: "top-right"
        }),
      ],
      "top-right"
    );
  }


  function normalizeSlideTitle(title) {
    return String(title || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function shouldShowObservationLayerForSlide(title) {
    return normalizeSlideTitle(title) !== "vigo";
  }
  function createSlidesPanel() {
    const panel = document.createElement("div");
    panel.className = "slides-panel esri-widget";

    const title = document.createElement("div");
    title.className = "slides-panel__title";
    title.textContent = "Marcadores de escena";
    panel.appendChild(title);

    const slides = webscene.presentation && webscene.presentation.slides;

    if (!slides || slides.length === 0) {
      const empty = document.createElement("div");
      empty.className = "slides-panel__empty";
      empty.textContent = "Esta WebScene no contiene slides.";
      panel.appendChild(empty);
      return panel;
    }

    slides.forEach((slide, index) => {
      const button = document.createElement("button");
      button.className = "slides-panel__item";
      button.type = "button";

      const thumbnailUrl =
        slide.thumbnail &&
        (slide.thumbnail.url || slide.thumbnail.href || slide.thumbnail.src);

      if (thumbnailUrl) {
        const image = document.createElement("img");
        image.className = "slides-panel__thumbnail";
        image.src = thumbnailUrl;
        image.alt = "";
        button.appendChild(image);
      }

      const slideTitle = getSlideTitle(slide, index);

      const label = document.createElement("span");
      label.className = "slides-panel__label";
      label.textContent = slideTitle;
      button.appendChild(label);

      button.addEventListener("click", () => {
        button.classList.add("slides-panel__item--active");

        slide
          .applyTo(view)
          .then(() => {
            enforceSceneContent({
              observationVisible: shouldShowObservationLayerForSlide(slideTitle)
            });
            suppressNativeSun();
            updateEclipsePosition();

            window.setTimeout(() => {
              enforceSceneContent({
                observationVisible: shouldShowObservationLayerForSlide(slideTitle)
              });
              suppressNativeSun();
              updateEclipsePosition();
            }, 250);
          })
          .finally(() => {
            button.classList.remove("slides-panel__item--active");
          });
      });

      panel.appendChild(button);
    });

    return panel;
  }
});


































