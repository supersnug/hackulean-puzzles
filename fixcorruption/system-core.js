(() => {
  const KEY = "hackulean_puzzle05_system_core";
  const ERRORS = [
    "ERR 0x5C · ARCHIVE SECTOR UNREADABLE",
    "ERR 0x17 · ROUTE TABLE CHECKSUM FAIL",
    "ERR 0x09 · BOOT IMAGE NOT VERIFIED",
    "ERR 0xA9 · INDEX SNAPSHOT MISMATCH",
    "ERR 0xF0 · TRUST ANCHOR EXPIRED",
    "ERR 0x3D · PAYLOAD QUARANTINE BREACH",
    "ERR 0x71 · MANIFEST SIGNATURE INVALID",
    "ERR 0x2B · TIMELINE SEQUENCE BROKEN",
  ];
  function read() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === "object" ? v : null; } catch (_) { return null; } }
  function write(patch) { try { localStorage.setItem(KEY, JSON.stringify({ ...(read() || {}), ...patch })); } catch (_) {} }
  let root = null, timers = [], raf = 0;
  function later(fn, ms) { const id = setTimeout(() => { timers = timers.filter(t => t !== id); fn(); }, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function begin() {
    if (document.querySelector(".psc-stage")) return;
    const saved = read();
    // A saved arrival means a previous session already completed the slow
    // approach: rebuild settled immediately instead of replaying it.
    if (saved?.arrived) return resume();
    // A saved finale resumes mid-sequence instead of replaying.
    if (saved?.finale) return resumeFinale(saved.finale);
    build(true);
  }
  function build(arriving) {
    root = document.createElement("main");
    root.className = "psc-stage";
    root.setAttribute("aria-label", "System core");
    root.innerHTML = '<div class="psc-void" aria-hidden="true"></div><section class="psc-core" aria-label="System core section"><h2>SYSTEM CORE</h2><div class="psc-orb" role="img" aria-label="Glowing red core"></div></section><div class="psc-errors" aria-label="Error messages"></div>';
    document.body.append(root);
    if (arriving) {
      // Slow approach: the core section drifts closer over ~8s, then holds.
      root.classList.add("psc-approaching");
      later(() => {
        if (!root.isConnected) return;
        root.classList.remove("psc-approaching");
        root.classList.add("psc-arrived");
        write({ arrived: true });
        armOrb();
        seedErrors(1);
      }, 8000);
      // Ambient errors fire continuously while approaching and after arrival.
      keepFiring();
      return;
    }
    root.classList.add("psc-arrived");
    armOrb();
    seedErrors(1);
    keepFiring();
  }
  // Continuous fire: exactly one live error at a time — a new one only
  // launches after the previous flies off.
  function keepFiring() {
    const spawn = () => {
      if (!root?.isConnected || root.dataset.finale) return;
      if (root.querySelectorAll(".psc-error").length < 1) seedErrors(1);
      later(spawn, 1800 + Math.random() * 1200);
    };
    later(spawn, 2000);
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); cancelAnimationFrame(raf); }, { once: true });
  }
  function resume() {
    if (document.querySelector(".psc-stage")) return;
    // A saved finale resumes mid-sequence instead of rebuilding settled.
    const saved = read() || {};
    if (saved.finale) return resumeFinale(saved.finale);
    // Rebuild the settled core instantly: no approach animation, no dive
    // replay — the endpoint simply is.
    const wasArrived = !!saved.arrived;
    build(false);
    root.classList.add("psc-instant");
    if (!wasArrived) write({ arrived: true });
  }
  function seedErrors(n) {
    const layer = root.querySelector(".psc-errors");
    const W = Math.max(1, innerWidth), H = Math.max(1, innerHeight);
    for (let i = 0; i < n; i++) {
      // Radial burst: every error launches from the orb and flies off-screen.
      // Nothing fades mid-flight.
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.hypot(W, H) / 2 + 120;
      const msg = document.createElement("div");
      msg.className = "psc-error";
      msg.textContent = ERRORS[Math.floor(Math.random() * ERRORS.length)];
      msg.style.setProperty("--psc-dx", `${Math.cos(angle) * dist}px`);
      msg.style.setProperty("--psc-dy", `${Math.sin(angle) * dist}px`);
      layer.append(msg);
      setTimeout(() => msg.remove(), 4600);
    }
  }
  // Clicking the settled orb zooms into a nest of spiders. Hold the cursor
  // to charge a shockwave; release to blast every spider in range.
  function armOrb() {
    if (root.dataset.finale || root.querySelector(".psc-orb").dataset.armed) return;
    root.querySelector(".psc-orb").dataset.armed = "1";
    root.querySelector(".psc-orb").style.cursor = "pointer";
    root.querySelector(".psc-orb").addEventListener("click", zoomIn, { once: true });
  }
  function sizeCoreCrossing() {
    const orb = root.querySelector(".psc-orb");
    const bounds = orb.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const corner = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // Keep the sphere's edge beyond every viewport corner at the crossing.
    const radius = orb.offsetWidth * 1.7 / 2;
    root.style.setProperty("--psc-crossing-scale", String((corner + 16) / radius));
  }
  function zoomIn() {
    const saved = read() || {};
    if (saved.nestCleared) return zoomOut();
    write({ arrived: true, finale: "nest" });
    root.dataset.finale = "nest";
    root.classList.add("psc-zooming");
    sizeCoreCrossing();
    root.querySelector(".psc-errors")?.remove();
    later(() => {
      if (!root.isConnected) return;
      root.classList.remove("psc-zooming");
      root.classList.add("psc-nest");
      buildNest();
    }, 1600);
  }
  function buildNest() {
    const layer = el("div", "psc-nest-layer");
    layer.setAttribute("aria-label", "Spider nest");
    for (let i = 0; i < 12; i++) {
      const s = el("div", "psc-nest-spider");
      s.setAttribute("role", "img"); s.setAttribute("aria-label", "Nest spider");
      s.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
      const angle = (i / 12) * Math.PI * 2 + Math.random() * .4;
      const dist = 24 + Math.random() * 26;
      s.style.left = `clamp(32px, ${50 + Math.cos(angle) * dist}%, 100% - 32px)`;
      s.style.top = `clamp(32px, ${52 + Math.sin(angle) * dist * .7}%, 100% - 32px)`;
      layer.append(s);
    }
    const ring = el("div", "psc-blast-ring"); ring.setAttribute("aria-hidden", "true");
    layer.append(ring);
    root.append(layer);
    let charging = null, chargeStart = 0, blasting = false;
    const status = el("p", "psc-nest-status", "Hold to charge a shockwave — release to blast the nest.");
    status.setAttribute("role", "status");
    root.append(status);
    layer.addEventListener("pointerdown", event => {
      if (event.button !== 0 || charging !== null || blasting) return;
      charging = event.pointerId; chargeStart = performance.now();
      try { layer.setPointerCapture(event.pointerId); } catch (_) {}
      ring.classList.add("psc-charging");
      event.preventDefault();
    });
    function resetCharge(event) {
      if (event.pointerId !== charging) return false;
      charging = null; ring.classList.remove("psc-charging");
      return true;
    }
    layer.addEventListener("pointerup", event => {
      if (!resetCharge(event)) return;
      const held = performance.now() - chargeStart;
      if (held < 350) { status.textContent = "Hold longer to charge a full shockwave."; return; }
      blasting = true;
      blast(layer, ring, status);
    });
    layer.addEventListener("pointercancel", resetCharge);
    layer.addEventListener("lostpointercapture", resetCharge);
  }
  function blast(layer, ring, status) {
    ring.classList.add("psc-blast");
    status.textContent = "Shockwave released.";
    const field = layer.getBoundingClientRect();
    const origin = ring.getBoundingClientRect();
    const x = origin.left + origin.width / 2;
    const y = origin.top + origin.height / 2;
    const baseRadius = ring.offsetWidth / 2;
    const initialRadius = baseRadius * 2.2;
    const outerRadius = Math.hypot(Math.max(x - field.left, field.right - x),
      Math.max(y - field.top, field.bottom - y)) + 12;
    const targets = [...layer.querySelectorAll(".psc-nest-spider")].map(spider => {
      const rect = spider.getBoundingClientRect();
      const distance = Math.hypot(Math.max(rect.left - x, x - rect.right, 0),
        Math.max(rect.top - y, y - rect.bottom, 0));
      return { spider, distance };
    }).sort((a, b) => a.distance - b.distance);
    let next = 0;
    const start = performance.now();
    function expand(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / 900));
      const radius = initialRadius + (outerRadius - initialRadius) * (1 - (1 - progress) ** 2);
      ring.style.transform = `scale(${radius / baseRadius})`;
      while (next < targets.length && targets[next].distance <= radius) {
        const { spider } = targets[next++];
        spider.classList.add("psc-dead");
        later(() => spider.remove(), 600);
      }
      if (progress < 1) {
        raf = requestAnimationFrame(expand);
        return;
      }
      raf = 0;
      ring.remove();
      status.textContent = "Nest cleared.";
      write({ arrived: true, finale: "nest", nestCleared: true });
      later(zoomOut, 900);
    }
    raf = requestAnimationFrame(expand);
  }
  // Zoom back out, purge red to blue automatically, shockwave, implosion,
  // screen crack, portal suction to Puzzle 2.
  function zoomOut() {
    write({ arrived: true, finale: "purge", nestCleared: true });
    root.dataset.finale = "purge";
    root.querySelector(".psc-nest-layer")?.remove();
    root.querySelector(".psc-nest-status")?.remove();
    root.classList.remove("psc-nest");
    root.classList.add("psc-zoom-out");
    sizeCoreCrossing();
    later(() => {
      if (!root.isConnected) return;
      root.classList.remove("psc-zoom-out");
      root.classList.add("psc-purge");
      write({ arrived: true, finale: "purge", nestCleared: true, purged: true });
    }, 1800);
    later(() => {
      if (!root.isConnected) return;
      shockwave();
    }, 4200);
  }
  function shockwave() {
    const orb = root.querySelector(".psc-orb");
    const r = orb.getBoundingClientRect();
    const wave = el("div", "psc-shockwave"); wave.setAttribute("aria-hidden", "true");
    wave.style.left = `${r.left + r.width / 2}px`;
    wave.style.top = `${r.top + r.height / 2}px`;
    root.append(wave);
    write({ arrived: true, finale: "shock", nestCleared: true, purged: true });
    root.dataset.finale = "shock";
    later(() => { if (root.isConnected) implode(); }, 1300);
  }
  function implode() {
    root.dataset.finale = "implode";
    root.classList.add("psc-implode");
    write({ arrived: true, finale: "implode", nestCleared: true, purged: true });
    later(() => {
      if (!root.isConnected) return;
      root.classList.add("psc-cracked");
      write({ arrived: true, finale: "cracked", nestCleared: true, purged: true });
    }, 1400);
    later(() => {
      if (!root.isConnected) return;
      openPortal();
    }, 2600);
  }
  function openPortal() {
    root.dataset.finale = "portal";
    const portal = el("div", "sf-portal psc-portal sf-forming");
    portal.setAttribute("role", "img"); portal.setAttribute("aria-label", "Portal");
    portal.innerHTML = "<i></i><i></i><i></i><b></b>";
    root.append(portal);
    write({ arrived: true, finale: "portal", nestCleared: true, purged: true });
    later(() => {
      if (!root.isConnected) return;
      portal.classList.remove("sf-forming");
      // Established portal-entry language: the portal expands to consume
      // the screen instead of fading it out.
      portal.classList.add("sf-portal-expand");
      root.classList.add("psc-suction");
      write({ arrived: true, finale: "suction", nestCleared: true, purged: true });
      // Save the Puzzle 5 flags the moment suction starts, not at
      // navigation — the tab may unload before the later timer fires.
      try {
        window.HackuleanRecoveryState.finishPuzzleFive();
        const map = JSON.parse(localStorage.getItem("hackulean_puzzle_completion_map") || "{}");
        map["05-fixcorruption"] = true;
        localStorage.setItem("hackulean_puzzle_completion_map", JSON.stringify(map));
      } catch (_) {}
    }, 1200);
    later(() => {
      location.href = new URL("../destroydatabase/", location.href).href;
    }, 2500);
  }
  function resumeFinale(stage) {
    build(false);
    root.classList.add("psc-instant");
    const idle = document.querySelector(".pdr-spider"); if (idle) idle.style.display = "none";
    const saved = read() || {};
    if (stage === "nest" && !saved.nestCleared) {
      root.dataset.finale = "nest";
      root.classList.remove("psc-instant");
      root.classList.add("psc-nest");
      root.querySelector(".psc-errors")?.remove();
      buildNest();
      return;
    }
    if (stage === "nest") return zoomOut();
    root.dataset.finale = stage;
    if (stage === "purge") root.classList.add("psc-purge");
    if (stage === "shock") { root.classList.add("psc-purge"); shockwave(); return; }
    if (stage === "implode") { root.classList.add("psc-purge", "psc-implode"); later(implode, 0); return; }
    if (stage === "cracked") { root.classList.add("psc-purge", "psc-implode", "psc-cracked"); later(openPortal, 0); return; }
    if (stage === "portal" || stage === "suction") { root.classList.add("psc-purge", "psc-implode", "psc-cracked"); openPortal(); return; }
  }
  window.addEventListener("pagehide", () => clearTimers(), { once: true });
  window.HackuleanSystemCore = Object.freeze({ begin, resume });
})();
