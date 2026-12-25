(function () {
  window.M3Heroes = window.M3Heroes || {};

  // Phones: the globe fills the card, so it spins faster on its own and is not
  // draggable (a sideways swipe anywhere on the card changes the slide).
  const IS_PHONE = window.matchMedia("(max-width: 960px)").matches;

  const GLOBE_OPTIONS = {
    autoRotate: true,
    autoRotateSpeed: IS_PHONE ? -1.4 : -0.5,
    autoRotateDelay: 0,
    autoRotateStart: 800,
    draggable: !IS_PHONE,
    grabCursor: !IS_PHONE,
    mapLandColor: "#121212",
    mapSeaColor: "#1a1a1a",
    mapBorderColor: "#242424",
    mapBorderWidth: 0.1,
    light: "simple",
    lightIntensity: 1,
    location: { lat: 42, lng: -125 },
    quality: window.innerWidth < 780 ? 4 : 6,
    shininess: 100,
    transparent: true,
    zoom: 1.25,
  };

  const VISIT_LOCATIONS = [
    { lat: 40.7128, lng: -74.006 },
    { lat: 34.0522, lng: -118.2437 },
    { lat: 41.8781, lng: -87.6298 },
    { lat: 29.7604, lng: -95.3698 },
    { lat: 33.749, lng: -84.388 },
    { lat: 25.7617, lng: -80.1918 },
    { lat: 37.7749, lng: -122.4194 },
    { lat: 47.6062, lng: -122.3321 },
    { lat: 39.7392, lng: -104.9903 },
    { lat: 42.3601, lng: -71.0589 },
    { lat: 32.7767, lng: -96.797 },
    { lat: 45.5152, lng: -122.6784 },
    { lat: 38.9072, lng: -77.0369 },
    { lat: 36.1699, lng: -115.1398 },
    { lat: 51.5074, lng: -0.1278 },
    { lat: 48.8566, lng: 2.3522 },
    { lat: 52.52, lng: 13.405 },
    { lat: 55.7558, lng: 37.6173 },
    { lat: 35.6762, lng: 139.6503 },
    { lat: 31.2304, lng: 121.4737 },
    { lat: 1.3521, lng: 103.8198 },
    { lat: 19.4326, lng: -99.1332 },
    { lat: -23.5505, lng: -46.6333 },
    { lat: -33.8688, lng: 151.2093 },
    { lat: 28.6139, lng: 77.209 },
    { lat: 25.2048, lng: 55.2708 },
    { lat: 43.6532, lng: -79.3832 },
    { lat: 49.2827, lng: -123.1207 },
    { lat: 35.9606, lng: -83.9207 },
    { lat: 36.1627, lng: -86.7816 },
    { lat: 35.2271, lng: -80.8431 },
    { lat: 39.9526, lng: -75.1652 },
    { lat: 40.4406, lng: -79.9959 },
    { lat: 42.3314, lng: -83.0458 },
    { lat: 39.9612, lng: -82.9988 },
    { lat: 38.2527, lng: -85.7585 },
    { lat: 27.9506, lng: -82.4572 },
    { lat: 28.5383, lng: -81.3792 },
    { lat: 30.2672, lng: -97.7431 },
    { lat: 33.4484, lng: -112.074 },
    { lat: 44.9778, lng: -93.265 },
    { lat: 39.0997, lng: -94.5786 },
    { lat: 35.7796, lng: -78.6382 },
  ];

  // Dot behavior is modeled on m3pixel.com (measured from the live site, Dec 2026).
  // m3pixel plots live visits: ~32 on load, then a poll every 5s that adds 1–6.
  // We run a bit busier than that (45 on load, 2–7 every 4s).
  // Each dot waits a random 1–10s, fades in, swells to 10x, settles to a small
  // ring + center point, and stays put. Here the visits are simulated.
  const DOT_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 19.8 19.8">' +
    '<circle cx="9.9" cy="9.9" r="7.8" style="fill:none;stroke:#e35425"/>' +
    '<circle cx="9.9" cy="9.9" r="2" style="fill:#e35425"/></svg>';

  const DOT_FADE_IN_MS = 700;
  const DOT_SWELL_MS = 700;
  const DOT_SETTLE_MS = 750;
  const DOT_FADE_OUT_MS = 500;
  const DOT_PEAK_SCALE = 0.25;
  const DOT_RESTING_SCALE = 0.025;

  const INITIAL_VISITS = 45; // dots queued when the globe loads
  const POLL_INTERVAL_MS = 4000; // how often new visits "arrive"
  const VISITS_PER_POLL_MIN = 2;
  const VISITS_PER_POLL_MAX = 7;
  const APPEAR_DELAY_MIN_MS = 1000; // random wait before a queued dot shows
  const APPEAR_DELAY_MAX_MS = 10000;
  const DOT_LIFETIME_MIN_MS = 45000; // how long a dot stays before fading out
  const DOT_LIFETIME_MAX_MS = 75000;

  let mapSvgPromise = null;

  function svgToDataUrl(svg) {
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  function loadMapSvg() {
    if (!mapSvgPromise) {
      mapSvgPromise = fetch("assets/earth-map.svg").then((response) => {
        if (!response.ok) throw new Error("Failed to load earth map");
        return response.text();
      });
    }
    return mapSvgPromise;
  }

  function loadDotImages() {
    return Promise.resolve({ dot: svgToDataUrl(DOT_SVG) });
  }

  function emptyEngine() {
    return { destroy() {}, pause() {}, resume() {}, resize() {}, setVisible() {} };
  }

  function renderFrame(earth) {
    if (!earth.ready) return;
    earth.updateBounds();
    earth.renderer.render(earth.scene, earth.camera);
  }

  function scheduleBoundsUpdate(earth) {
    window.requestAnimationFrame(() => {
      if (!earth.ready) return;
      earth.updateBounds();
      if (earth.paused) earth.renderer.render(earth.scene, earth.camera);
    });
    window.setTimeout(() => {
      if (!earth.ready) return;
      earth.updateBounds();
      if (earth.paused) earth.renderer.render(earth.scene, earth.camera);
    }, 650);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  // m3pixel's real traffic is mostly US (East Coast heavy), so weight toward it.
  const US_SHARE = 0.75;
  const isUs = (l) => l.lat > 24 && l.lat < 50 && l.lng > -130 && l.lng < -65;
  const US_LOCATIONS = VISIT_LOCATIONS.filter(isUs);
  const WORLD_LOCATIONS = VISIT_LOCATIONS.filter((l) => !isUs(l));

  function pickVisitLocation() {
    const pool = Math.random() < US_SHARE ? US_LOCATIONS : WORLD_LOCATIONS;
    const location = pool[Math.floor(Math.random() * pool.length)];
    return {
      lat: location.lat + (Math.random() - 0.5) * 1.5,
      lng: location.lng + (Math.random() - 0.5) * 1.5,
    };
  }

  function createVisitSimulation(earth, images) {
    const timers = new Set();
    const dots = new Set();
    let pollId = null;
    let paused = false;

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    }

    function removeDot(dot) {
      if (!dots.has(dot)) return;
      dots.delete(dot);
      dot.animate("opacity", 0, {
        duration: DOT_FADE_OUT_MS,
        easing: "in-quad",
        complete: () => dot.remove?.(),
      });
    }

    function showDot() {
      const dot = earth.addSprite({
        location: pickVisitLocation(),
        image: images.dot,
        imageResolution: 128,
        occlude: true,
        scale: 0,
        opacity: 0,
      });
      if (!dot) return;
      dots.add(dot);

      // Fade in, swell, then settle to a small resting dot.
      dot.animate("opacity", 1, {
        duration: DOT_FADE_IN_MS,
        easing: "in-out-quad",
        complete: () => {
          dot.animate("scale", DOT_PEAK_SCALE, {
            duration: DOT_SWELL_MS,
            easing: "out-quad",
            complete: () => {
              dot.animate("scale", DOT_RESTING_SCALE, {
                duration: DOT_SETTLE_MS,
                easing: "in-out-quad",
              });
            },
          });
        },
      });

      later(() => removeDot(dot), randomBetween(DOT_LIFETIME_MIN_MS, DOT_LIFETIME_MAX_MS));
    }

    function queueVisits(count) {
      for (let i = 0; i < count; i += 1) {
        later(() => {
          if (!paused) showDot();
        }, randomBetween(APPEAR_DELAY_MIN_MS, APPEAR_DELAY_MAX_MS));
      }
    }

    function poll() {
      queueVisits(Math.round(randomBetween(VISITS_PER_POLL_MIN, VISITS_PER_POLL_MAX)));
    }

    function startPolling() {
      if (pollId) return;
      pollId = window.setInterval(poll, POLL_INTERVAL_MS);
    }

    queueVisits(INITIAL_VISITS);
    startPolling();

    return {
      pause() {
        paused = true;
        if (pollId) window.clearInterval(pollId);
        pollId = null;
      },
      resume() {
        if (!paused) return;
        paused = false;
        startPolling();
      },
      destroy() {
        this.pause();
        timers.forEach((id) => window.clearTimeout(id));
        timers.clear();
        dots.forEach((dot) => dot.remove?.());
        dots.clear();
      },
    };
  }

  window.M3Heroes.mountM3PixelGlobe = async function mountM3PixelGlobe(container) {
    if (!window.Earth) return emptyEngine();

    const mount = document.createElement("div");
    mount.className = "feature-hero__earth";
    container.appendChild(mount);

    let dotImages;

    try {
      const [mapSvg, images] = await Promise.all([loadMapSvg(), loadDotImages()]);
      Earth.mapSvg = mapSvg;
      dotImages = images;
    } catch (error) {
      console.error("m3Pixel globe assets failed to load", error);
      container.innerHTML = "";
      return emptyEngine();
    }

    const earth = new Earth(mount, GLOBE_OPTIONS);
    let visitSimulation = null;

    const onReady = () => {
      visitSimulation = createVisitSimulation(earth, dotImages);
      scheduleBoundsUpdate(earth);
    };

    if (earth.ready) {
      onReady();
    } else {
      earth.addEventListener("ready", onReady, { once: true });
    }

    const resizeObserver = new ResizeObserver(() => scheduleBoundsUpdate(earth));
    resizeObserver.observe(container);

    return {
      destroy() {
        resizeObserver.disconnect();
        visitSimulation?.destroy();
        earth.destroy();
        container.innerHTML = "";
      },
      pause() {
        earth.paused = true;
        visitSimulation?.pause();
        renderFrame(earth);
      },
      resume() {
        earth.paused = false;
        visitSimulation?.resume();
        scheduleBoundsUpdate(earth);
      },
      resize() {
        scheduleBoundsUpdate(earth);
      },
      setVisible(isVisible) {
        if (!isVisible) {
          earth.paused = true;
        } else {
          earth.paused = false;
        }
        scheduleBoundsUpdate(earth);
      },
    };
  };
})();
