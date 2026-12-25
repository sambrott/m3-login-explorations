(function () {
  window.M3Heroes = window.M3Heroes || {};

  // Matches data-interval="4500" — finish one full pass before the next card.
  const LOOP_DELAY = 0.65;
  const FINAL_HOLD = 2.4;

  function skeletonAdMarkup(variant) {
    return `
      <div class="m3-ads-demo__ad m3-ads-demo__ad--${variant}">
        <div class="m3-ads-demo__sk m3-ads-demo__sk--title"></div>
        <div class="m3-ads-demo__sk m3-ads-demo__sk--body"></div>
        <div class="m3-ads-demo__sk m3-ads-demo__sk--body m3-ads-demo__sk--short"></div>
        <div class="m3-ads-demo__sk m3-ads-demo__sk--cta"></div>
      </div>
    `;
  }

  function buildMarkup() {
    return `
      <div class="m3-ads-demo" aria-hidden="true">
        <div class="m3-ads-demo__stage">
          <div class="m3-ads-demo__browser">
            <div class="m3-ads-demo__browser-chrome">
              <span></span><span></span><span></span>
            </div>
            <div class="m3-ads-demo__browser-body">
              <div class="m3-ads-demo__search-row">
                <div class="m3-ads-demo__google-logo" aria-hidden="true">
                  <span class="m3-ads-demo__g m3-ads-demo__g--b">G</span><span
                  class="m3-ads-demo__g m3-ads-demo__g--r">o</span><span
                  class="m3-ads-demo__g m3-ads-demo__g--y">o</span><span
                  class="m3-ads-demo__g m3-ads-demo__g--b">g</span><span
                  class="m3-ads-demo__g m3-ads-demo__g--g">l</span><span
                  class="m3-ads-demo__g m3-ads-demo__g--r">e</span>
                </div>
                <div class="m3-ads-demo__search-bar"></div>
                <div class="m3-ads-demo__search-btn"></div>
              </div>
              <div class="m3-ads-demo__serp">
                <div class="m3-ads-demo__serp-main">
                  <div class="m3-ads-demo__result-hero"></div>
                  <div class="m3-ads-demo__result">
                    <div class="m3-ads-demo__result-title"></div>
                    <div class="m3-ads-demo__result-line"></div>
                    <div class="m3-ads-demo__result-line m3-ads-demo__result-line--short"></div>
                  </div>
                  <div class="m3-ads-demo__result">
                    <div class="m3-ads-demo__result-title"></div>
                    <div class="m3-ads-demo__result-line"></div>
                    <div class="m3-ads-demo__result-line m3-ads-demo__result-line--short"></div>
                  </div>
                </div>
                <div class="m3-ads-demo__serp-sidebar">
                  <div class="m3-ads-demo__ad-slot">
                    <div class="m3-ads-demo__slot-placeholder"></div>
                    <div class="m3-ads-demo__slot-glow-clip">
                      <div class="m3-ads-demo__slot-glow-blob"></div>
                    </div>
                    <div class="m3-ads-demo__slot-ad">${skeletonAdMarkup("vibrant")}</div>
                  </div>
                  <div class="m3-ads-demo__sidebar-block"></div>
                  <div class="m3-ads-demo__sidebar-block"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="m3-ads-demo__float-wrap">
            <div class="m3-ads-demo__float-glow-clip">
              <div class="m3-ads-demo__float-glow-blob"></div>
            </div>
            ${skeletonAdMarkup("boring")}
            ${skeletonAdMarkup("vibrant")}
          </div>
        </div>
      </div>
    `;
  }

  const GLOW = {
    fadeIn: 0.28,
    sweep: 1.05,
    fadeOut: 0.38,
    fadeOutAt: 0.62,
    revealStart: 0.34,
  };

  function makeLiquidGlowTL(blobEl, options = {}) {
    const { onReveal } = options;
    blobEl._revealed = 0;

    const sub = gsap.timeline();

    sub.fromTo(
      blobEl,
      { xPercent: 0, yPercent: -50, opacity: 0 },
      { opacity: 1, duration: GLOW.fadeIn, ease: "power2.out" }
    );

    sub.to(
      blobEl,
      {
        xPercent: -50,
        yPercent: 0,
        duration: GLOW.sweep,
        ease: "sine.inOut",
        onUpdate() {
          if (!onReveal) return;
          const progress = this.progress();
          if (progress < GLOW.revealStart) return;
          const revealT = (progress - GLOW.revealStart) / (1 - GLOW.revealStart);
          const next = Math.min(1, revealT);
          if (next <= blobEl._revealed) return;
          blobEl._revealed = next;
          onReveal(next);
        },
      },
      0
    );

    sub.to(blobEl, { opacity: 0, duration: GLOW.fadeOut, ease: "power2.in" }, GLOW.fadeOutAt);

    return sub;
  }

  // On-screen size ÷ layout size: how much CSS transforms (e.g. the demo's
  // phone scale-down) shrink this element. Rect-based measurements are divided
  // by it so the ad isn't shrunk twice and docks in the right place.
  function cssScale(el) {
    if (!el || !el.offsetWidth) return 1;
    const s = el.getBoundingClientRect().width / el.offsetWidth;
    return s > 0 ? s : 1;
  }

  function syncFloatSize(floatWrap, slot) {
    // Layout size, not the on-screen (already scaled) size.
    const w = slot.offsetWidth;
    const h = slot.offsetHeight;
    if (w > 4 && h > 4) {
      floatWrap.style.width = `${w}px`;
      floatWrap.style.height = `${h}px`;
      floatWrap.style.boxSizing = "border-box";
      return true;
    }
    return false;
  }

  function measureDockOffset(floatWrap, slot) {
    const fr = floatWrap.getBoundingClientRect();
    const sl = slot.getBoundingClientRect();
    if (!fr.width || !sl.width) return { x: 0, y: 0 };

    const k = cssScale(floatWrap.parentElement);
    return {
      x: (sl.left + sl.width / 2 - (fr.left + fr.width / 2)) / k,
      y: (sl.top + sl.height / 2 - (fr.top + fr.height / 2)) / k,
    };
  }

  function isHorizontalCard(container) {
    return Boolean(container.closest(".accordion-showcase--horizontal"));
  }

  function isCarouselCard(container) {
    return Boolean(container.closest(".carousel-showcase"));
  }

  function getIntroAnchor(container) {
    if (isCarouselCard(container)) {
      return { left: "50%", top: "46%" };
    }
    return isHorizontalCard(container)
      ? { left: "83.333%", top: "44%" }
      : { left: "50%", top: "44%" };
  }

  function getBrowserOffscreen(container) {
    if (isCarouselCard(container)) {
      // Parked past the right edge of the carousel (the viewport clips it) and hidden.
      return { xPercent: 130, opacity: 0 };
    }
    return isHorizontalCard(container)
      ? { xPercent: 118, opacity: 0.96 }
      : { xPercent: -118, opacity: 0.96 };
  }

  window.M3Heroes.mountM3AdsGoogle = async function mountM3AdsGoogle(container) {
    if (!window.gsap) {
      return { destroy() {}, pause() {}, resume() {}, setVisible() {}, resize() {} };
    }

    container.innerHTML = buildMarkup();
    container.classList.add("feature-hero__ads-mount");

    const stage = container.querySelector(".m3-ads-demo__stage");
    const browser = container.querySelector(".m3-ads-demo__browser");
    const floatWrap = container.querySelector(".m3-ads-demo__float-wrap");
    const boringAd = floatWrap.querySelector(".m3-ads-demo__ad--boring");
    const vibrantAd = floatWrap.querySelector(".m3-ads-demo__ad--vibrant");
    const floatBlob = floatWrap.querySelector(".m3-ads-demo__float-glow-blob");
    const slot = container.querySelector(".m3-ads-demo__ad-slot");
    const slotAd = container.querySelector(".m3-ads-demo__slot-ad");
    const slotPlaceholder = container.querySelector(".m3-ads-demo__slot-placeholder");
    const slotGlowBlob = container.querySelector(".m3-ads-demo__slot-glow-blob");

    const INTRO_SCALE = 2.55;

    function getIntroScale() {
      return isCarouselCard(container) ? 1.35 : INTRO_SCALE;
    }
    let dockOffset = { x: 0, y: 0 };
    let master = null;
    let cancelled = false;
    let isPlaying = false;
    let rafId = null;
    let nextPassCall = null;
    let stableW = 0;
    let stableH = 0;
    let stableCount = 0;

    function resetScene() {
      const anchor = getIntroAnchor(container);
      const horizontal = isHorizontalCard(container);
      syncFloatSizeFromSlot();
      floatBlob._revealed = 0;
      slotGlowBlob._revealed = 0;
      gsap.set(browser, getBrowserOffscreen(container));
      gsap.set(floatWrap, {
        xPercent: -50,
        yPercent: -50,
        left: anchor.left,
        top: anchor.top,
        x: 0,
        y: 0,
        scale: getIntroScale(),
        opacity: 1,
      });
      gsap.set(boringAd, { opacity: 1 });
      gsap.set(vibrantAd, { opacity: 0 });
      gsap.set(floatBlob, { xPercent: 0, yPercent: -50, opacity: 0 });
      gsap.set(slotGlowBlob, { xPercent: 0, yPercent: -50, opacity: 0 });
      gsap.set(slotAd, { opacity: 0, scale: 1 });
      gsap.set(slotPlaceholder, { opacity: horizontal ? 0 : 1 });
    }

    function crossfadeIntroAds(amount) {
      gsap.set(boringAd, { opacity: 1 - amount });
      gsap.set(vibrantAd, { opacity: amount });
    }

    function syncFloatSizeFromSlot() {
      return syncFloatSize(floatWrap, slot);
    }

    function prepareDock() {
      syncFloatSizeFromSlot();
      gsap.set(floatWrap, { scale: 1 });
      dockOffset = measureDockOffset(floatWrap, slot);
    }

    function buildTimeline() {
      const horizontal = isHorizontalCard(container);
      const carousel = isCarouselCard(container);
      const browserExit = carousel ? 130 : horizontal ? 118 : -118;

      // No gsap repeat: wrapping a repeating timeline reverts its tweens to their
      // recorded start values (e.g. the slot ad back to visible). Each pass is a
      // clean restart instead — see restartPass().
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power2.inOut" },
        onComplete: scheduleNextPass,
      });

      tl.addLabel("intro", 0.2);
      tl.add(
        makeLiquidGlowTL(floatBlob, {
          onReveal: crossfadeIntroAds,
        }),
        "intro"
      );
      tl.to({}, { duration: 0.35 }, "intro+=1.05");

      if (horizontal) {
        tl.addLabel("browser", "intro+=1.4");
        tl.to(browser, { xPercent: 0, opacity: 1, duration: 0.82, ease: "power3.out" }, "browser");

        tl.addLabel("scale", "browser+=0.82");
        tl.to(floatWrap, { scale: 1, duration: 0.68, ease: "power2.out" }, "scale");

        tl.addLabel("dock", "scale+=0.55");
        tl.call(prepareDock, null, "dock");
        tl.to(
          floatWrap,
          {
            x: () => dockOffset.x,
            y: () => dockOffset.y,
            scale: 1,
            duration: 0.88,
            ease: "power3.inOut",
          },
          "dock"
        );

        tl.addLabel("complete", "dock+=0.88");
        tl.to({}, { duration: FINAL_HOLD }, "complete");
        tl.addLabel("outro", `complete+=${FINAL_HOLD}`);
        tl.to(floatWrap, { opacity: 0, duration: 0.38, ease: "power2.in" }, "outro");
        tl.to(browser, { xPercent: browserExit, duration: 0.72, ease: "power2.inOut" }, "outro+=0.12");
        tl.to(
          floatWrap,
          {
            x: 0,
            y: 0,
            scale: getIntroScale(),
            opacity: 1,
            duration: 0.72,
            ease: "power2.inOut",
          },
          "outro+=0.18"
        );
        tl.call(crossfadeIntroAds.bind(null, 0), null, "outro+=0.18");

        return tl;
      }

      tl.addLabel("browser", "intro+=1.5");
      tl.to(browser, { xPercent: 0, opacity: 1, duration: 0.82, ease: "power3.out" }, "browser");
      tl.to(floatWrap, { scale: 1, duration: 0.68, ease: "power2.out" }, "browser+=0.12");

      tl.addLabel("dock", "browser+=0.82");
      tl.call(prepareDock, null, "dock");
      tl.to(
        floatWrap,
        {
          x: () => dockOffset.x,
          y: () => dockOffset.y,
          scale: 1,
          duration: 0.88,
          ease: "power3.inOut",
        },
        "dock"
      );

      // The slot stays blank until the floating ad has landed on it, then the
      // ad hands off to the slot and a glow sweeps across it.
      tl.addLabel("landed", "dock+=0.88");
      tl.call(
        () => {
          gsap.set(slotPlaceholder, { opacity: 0 });
          gsap.set(slotAd, { opacity: 1, scale: 1 });
        },
        null,
        "landed"
      );
      tl.to(floatWrap, { opacity: 0, duration: 0.22, ease: "power2.in" }, "landed+=0.04");
      tl.add(makeLiquidGlowTL(slotGlowBlob), "landed+=0.04");

      tl.addLabel("complete", "landed+=1.1");
      tl.to({}, { duration: FINAL_HOLD }, "complete");
      tl.addLabel("outro", `complete+=${FINAL_HOLD}`);
      tl.to(slotAd, { opacity: 0, scale: 1, duration: 0.38, ease: "power2.in" }, "outro");
      tl.to(slotPlaceholder, { opacity: 1, duration: 0.32 }, "outro+=0.06");
      tl.to(
        browser,
        { xPercent: browserExit, opacity: carousel ? 0 : 0.96, duration: 0.72, ease: "power2.inOut" },
        "outro+=0.12"
      );
      tl.to(
        floatWrap,
        {
          x: 0,
          y: 0,
          scale: getIntroScale(),
          opacity: 1,
          duration: 0.72,
          ease: "power2.inOut",
        },
        "outro+=0.18"
      );
      tl.call(crossfadeIntroAds.bind(null, 0), null, "outro+=0.18");

      return tl;
    }

    function cancelNextPass() {
      nextPassCall?.kill();
      nextPassCall = null;
    }

    function restartPass() {
      // Rewind first (this reverts tweens), then wipe recorded values, then put
      // the scene in its first-pass state, then play.
      master.pause(0);
      master.invalidate();
      resetScene();
      master.play(0);
    }

    function scheduleNextPass() {
      cancelNextPass();
      nextPassCall = gsap.delayedCall(LOOP_DELAY, () => {
        nextPassCall = null;
        if (cancelled || !isPlaying || !master) return;
        restartPass();
      });
    }

    function cancelLayoutWait() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      stableW = 0;
      stableH = 0;
      stableCount = 0;
    }

    function startFromBeginning() {
      if (cancelled || !isPlaying) return;

      if (!syncFloatSizeFromSlot()) {
        waitForLayoutThenStart();
        return;
      }

      cancelNextPass();

      if (!master) {
        resetScene();
        master = buildTimeline();
        master.play(0);
        return;
      }

      restartPass();
    }

    function waitForLayoutThenStart() {
      if (cancelled || !isPlaying) return;

      const rect = slot.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      if (w > 4 && h > 4 && w === stableW && h === stableH) {
        stableCount += 1;
      } else {
        stableW = w;
        stableH = h;
        stableCount = 0;
      }

      if (stableCount >= 4) {
        startFromBeginning();
        return;
      }

      rafId = requestAnimationFrame(waitForLayoutThenStart);
    }

    resetScene();

    return {
      destroy() {
        cancelled = true;
        isPlaying = false;
        cancelLayoutWait();
        cancelNextPass();
        master?.kill();
        master = null;
        container.innerHTML = "";
        container.classList.remove("feature-hero__ads-mount");
      },
      pause() {
        isPlaying = false;
        cancelLayoutWait();
        cancelNextPass();
        master?.pause(0);
        resetScene();
      },
      resume() {
        if (cancelled) return;
        isPlaying = true;
        cancelLayoutWait();
        waitForLayoutThenStart();
      },
      setVisible() {},
      resize() {
        if (cancelled) return;
        syncFloatSizeFromSlot();
        if (!isPlaying) {
          master?.pause(0);
          resetScene();
          return;
        }
        startFromBeginning();
      },
    };
  };
})();
