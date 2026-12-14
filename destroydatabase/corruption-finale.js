(() => {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const boxCenter = rect => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  const random = (min, max) => min + Math.random() * (max - min);
  const commands = [
    "forge archive records",
    "reroute trust to spider",
    "replicate corruption",
    "discard recovery snapshots",
    "overwrite integrity verdict",
  ];
  const injected = [
    "Archive ownership transferred to SPIDER.",
    "Operator credentials replaced with a shadow identity.",
    "Trusted replicas now point to corrupted records.",
    "Recovery snapshots marked as counterfeit.",
    "Integrity monitor reports the injected verdict.",
    "Database Management rebuilt under new ownership.",
  ];

  function createStage(phase) {
    const stage = document.createElement("div");
    stage.className = "p2-finale-stage";
    stage.dataset.phase = phase;
    document.body.append(stage);
    return stage;
  }

  function flyOff(node, angle, duration, rotation, easing = "cubic-bezier(.24,.63,.66,1)") {
    const rect = node.getBoundingClientRect();
    const distance = Math.hypot(innerWidth, innerHeight) + Math.hypot(rect.width, rect.height);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    node.animate([
      { transform: "none" },
      { transform: `translate(${x}px, ${y}px) rotate(${rotation}deg)` },
    ], { duration, easing, fill: "forwards" }).finished.then(() => node.remove());
  }

  function explodeErrors(stage, overflow) {
    const log = document.getElementById("management-log-entries");
    const bounds = log.getBoundingClientRect();
    const visibleRows = [...log.querySelectorAll('[data-level="ERROR"]')].filter(node => {
      const rect = node.getBoundingClientRect();
      return rect.bottom > bounds.top && rect.top < bounds.bottom && rect.bottom > 0 && rect.top < innerHeight;
    });
    const lines = [...(overflow?.querySelectorAll(".p2-overflow-error") ?? []), ...visibleRows];
    if (!reducedMotion()) {
      const burstEasing = "cubic-bezier(.3,.23,.65,.95)";
      const burstAt = { x: innerWidth * .5, y: Math.min(innerHeight - 30, Math.max(innerHeight * .48, bounds.top)) };
      const flash = document.createElement("div");
      flash.className = "p2-error-burst";
      flash.style.left = `${burstAt.x}px`;
      flash.style.top = `${burstAt.y}px`;
      stage.append(flash);
      flash.addEventListener("animationend", () => flash.remove(), { once: true });
      for (let index = 0; index < 42; index++) {
        const spark = document.createElement("i");
        spark.className = "p2-error-spark";
        spark.style.left = `${burstAt.x + random(-20, 20)}px`;
        spark.style.top = `${burstAt.y + random(-12, 12)}px`;
        spark.style.width = `${random(3, 14)}px`;
        stage.append(spark);
        flyOff(spark, random(0, Math.PI * 2), random(1250, 2050), random(-65, 65), burstEasing);
      }
      for (const line of lines) {
        const rect = line.getBoundingClientRect();
        const center = boxCenter(rect);
        const angle = Math.atan2(center.y - burstAt.y, center.x - burstAt.x);
        const cuts = [
          "polygon(0 0, 36% 0, 22% 49%, 31% 100%, 0 100%)",
          "polygon(36% 0, 70% 0, 61% 64%, 76% 100%, 31% 100%, 22% 49%)",
          "polygon(70% 0, 100% 0, 100% 100%, 76% 100%, 61% 64%)",
        ];
        cuts.forEach((clipPath, index) => {
          const shard = document.createElement("span");
          shard.className = "p2-error-shard";
          shard.setAttribute("aria-hidden", "true");
          shard.textContent = line.textContent;
          Object.assign(shard.style, {
            left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`,
            clipPath,
          });
          stage.append(shard);
          flyOff(shard, angle + (index - 1) * .45 + random(-.2, .2), random(1550, 2500), random(-70, 70), burstEasing);
        });
      }
    }
    overflow?.querySelector(".p2-overflow-spill")?.remove();
    log.replaceChildren();
  }

  async function expandFractures(stage, origin) {
    const svg = document.createElementNS(svgNamespace, "svg");
    svg.classList.add("p2-finale-cracks");
    svg.setAttribute("aria-hidden", "true");
    stage.append(svg);
    const animations = [];
    function draw(points, delay, duration, branch = false) {
      const path = document.createElementNS(svgNamespace, "path");
      path.setAttribute("pathLength", "1");
      path.setAttribute("d", `M${points.map(({ x, y }) => `${x},${y}`).join(" L")}`);
      if (branch) path.classList.add("p2-crack-branch");
      svg.append(path);
      if (!reducedMotion()) {
        animations.push(path.animate([
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0 },
        ], { delay, duration, easing: "linear", fill: "both" }).finished);
      }
    }
    function extend(start, angle, reach, count) {
      const points = [start];
      for (let i = 1; i <= count; i++) {
        const step = reach / count * random(.65, 1.35);
        angle += random(-.55, .55);
        const previous = points.at(-1);
        points.push({ x: previous.x + Math.cos(angle) * step, y: previous.y + Math.sin(angle) * step });
      }
      return points;
    }
    const reach = Math.hypot(innerWidth, innerHeight);
    const rotation = random(0, Math.PI * 2);
    for (let index = 0; index < 9; index++) {
      const angle = rotation + index * Math.PI * 2 / 9 + random(-.32, .32);
      const count = Math.floor(random(6, 11));
      const points = extend(origin, angle, reach * random(.46, 1.38), count);
      const duration = random(3200, 5000);
      draw(points, 0, duration);
      for (let fork = 1; fork < count - 1; fork += Math.floor(random(1, 4))) {
        const direction = angle + random(.34, 1.3) * (Math.random() < .5 ? -1 : 1);
        const delay = duration * fork / count;
        draw(extend(points[fork], direction, reach * random(.08, .32), Math.floor(random(3, 7))), delay, Math.min(5000 - delay, random(500, 1500)), true);
      }
    }
    await Promise.all([wait(5000), ...animations]);
    return svg;
  }

  function shatter(element, stage, count, { impact, duration = [840, 1500], easing } = {}) {
    if (reducedMotion()) return;
    const rect = element.getBoundingClientRect();
    const center = impact ?? boxCenter(rect);
    const points = Array.from({ length: count }, () => ({ x: random(0, rect.width), y: random(0, rect.height) }));
    for (const point of points) {
      let polygon = [{ x: 0, y: 0 }, { x: rect.width, y: 0 }, { x: rect.width, y: rect.height }, { x: 0, y: rect.height }];
      // Clip each shard to the area nearer its own impact point than its neighbors.
      for (const neighbor of points) {
        if (neighbor === point || !polygon.length) continue;
        const dx = neighbor.x - point.x;
        const dy = neighbor.y - point.y;
        const side = vertex => (2 * vertex.x - point.x - neighbor.x) * dx + (2 * vertex.y - point.y - neighbor.y) * dy;
        const clipped = [];
        let previous = polygon.at(-1);
        for (const vertex of polygon) {
          const before = side(previous);
          const after = side(vertex);
          if ((before > 0) !== (after > 0)) {
            const mix = before / (before - after);
            clipped.push({ x: previous.x + (vertex.x - previous.x) * mix, y: previous.y + (vertex.y - previous.y) * mix });
          }
          if (after <= 0) clipped.push(vertex);
          previous = vertex;
        }
        polygon = clipped;
      }
      if (polygon.length < 3) continue;
      const piece = element.cloneNode(true);
      piece.removeAttribute("id");
      piece.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
      piece.inert = true;
      piece.setAttribute("aria-hidden", "true");
      piece.classList.remove("is-flicker-in", "p2-decoy-glitch");
      piece.classList.add("p2-glass-shard");
      const clipPath = `polygon(${polygon.map(({ x, y }) => `${x}px ${y}px`).join(", ")})`;
      Object.assign(piece.style, {
        left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, clipPath,
      });
      stage.append(piece);
      const angle = Math.atan2(rect.top + point.y - center.y, rect.left + point.x - center.x);
      flyOff(piece, angle + random(-.3, .3), random(...duration), random(-25, 25), easing);
    }
  }

  function openPortal(save, stage = createStage("portal")) {
    document.body.classList.add("p2-finale-hidden");
    stage.dataset.phase = "portal";
    const portal = document.createElement("button");
    portal.type = "button";
    portal.className = "sf-portal sf-forming p2-finale-portal";
    portal.setAttribute("aria-label", "Enter portal");
    portal.innerHTML = "<i></i><i></i><i></i><b></b>";
    stage.append(portal);
    save("portal");
    portal.addEventListener("click", async () => {
      portal.disabled = true;
      save("decoy");
      portal.classList.remove("sf-forming");
      portal.classList.add("sf-portal-expand");
      await wait(1100);
      stage.remove();
      showDecoy(save);
    }, { once: true });
  }

  async function breakout(overflow, effects, save) {
    const stage = createStage("fracture");
    const anchor = document.querySelector(".p2-corruption-anchor");
    const origin = boxCenter(anchor.getBoundingClientRect());
    explodeErrors(stage, overflow);
    const fractures = await expandFractures(stage, origin);
    const breakMotion = { impact: origin, duration: [2200, 3350], easing: "cubic-bezier(.44,.1,.72,.9)" };
    shatter(document.getElementById("management-screen"), stage, 18, breakMotion);
    shatter(fractures, stage, 15, breakMotion);
    fractures.remove();
    effects.remove();
    overflow?.remove();
    openPortal(save, stage);
  }

  function createSpider() {
    const spider = document.createElement("div");
    spider.className = "p2-finale-spider hk-spider-sprite";
    spider.setAttribute("role", "img");
    spider.setAttribute("aria-label", "Spider");
    spider.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    return spider;
  }

  async function moveSpider(spider, from, to, duration) {
    spider.style.left = `${from.x}px`;
    spider.style.top = `${from.y}px`;
    if (!reducedMotion()) {
      await spider.animate([
        { transform: "none" },
        { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px)` },
      ], { duration, easing: "ease-in-out" }).finished;
    }
    spider.style.left = `${to.x}px`;
    spider.style.top = `${to.y}px`;
  }

  function prepareTakeover() {
    const shell = document.querySelector("main.shell");
    const management = document.getElementById("management-screen");
    management.classList.remove("is-flicker-in");
    management.querySelectorAll(".p2-overflow-red").forEach(node => node.classList.remove("p2-overflow-red"));
    const access = document.getElementById("access-state");
    access.textContent = "Corrupted Access";
    const controls = [...document.querySelectorAll("#management-command-list .command-button")];
    controls.forEach((button, index) => {
      button.textContent = commands[index];
      button.disabled = true;
      button.style.removeProperty("visibility");
    });
    const log = document.getElementById("management-log-entries");
    log.style.removeProperty("height");
    log.classList.remove("p2-corruption-logs");
    log.replaceChildren(...injected.map(injectedEntry));
    log.parentElement.setAttribute("aria-live", "off");
    document.body.classList.add("p2-taken-over");
    return shell;
  }

  function injectedEntry(message) {
    const entry = document.createElement("p");
    entry.textContent = `[INJECTED] ${message}`;
    return entry;
  }

  function loopInjectedLog() {
    const log = document.getElementById("management-log-entries");
    const messages = [...injected, ...commands.map(command => `Command replayed: ${command}.`)];
    let index = 0;
    setInterval(() => {
      log.firstElementChild.remove();
      log.append(injectedEntry(messages[index]));
      log.scrollTop = log.scrollHeight;
      index = (index + 1) % messages.length;
    }, 520);
  }

  function attachSpider(shell, spider, top) {
    spider.style.left = "78%";
    spider.style.top = `${top}px`;
    shell.append(spider);
  }

  function startSwarm(spider, save) {
    window.HackuleanPuzzleTwoSwarm.start({ spider, createSpider, moveSpider, save });
  }

  function restoreTakeover(save, phase) {
    const shell = prepareTakeover();
    document.body.classList.remove("p2-finale-hidden");
    loopInjectedLog();
    if (phase !== "taken-over") {
      window.HackuleanPuzzleTwoSwarm.restore({ createSpider, moveSpider, save, phase });
    } else {
      const spider = createSpider();
      attachSpider(shell, spider, 33);
      startSwarm(spider, save);
    }
  }

  function flashScan(rect, origin) {
    const scan = document.createElement("div");
    scan.className = "p2-rebuild-scan";
    scan.setAttribute("aria-hidden", "true");
    Object.assign(scan.style, {
      left: `${rect.left}px`, top: `${origin.y}px`, width: `${rect.width}px`,
    });
    scan.style.setProperty("--scan-origin", `${origin.x - rect.left}px`);
    document.body.append(scan);
    scan.addEventListener("animationend", () => scan.remove(), { once: true });
  }

  async function reconstructInterface(stage, spider, from, save) {
    const shell = prepareTakeover();
    const sections = [...document.querySelector("#management-screen").children];
    spider.classList.add("p2-rebuild-spider");
    document.body.append(spider);
    shell.classList.add("p2-reconstructing");
    document.body.classList.remove("p2-finale-hidden");
    stage.dataset.phase = "rebuild";

    const started = performance.now();
    let position = from;
    for (const [index, section] of sections.entries()) {
      const rect = section.getBoundingClientRect();
      const target = {
        x: Math.max(34, Math.min(innerWidth - 34, index % 2 === 0 ? rect.right - 24 : rect.left + 24)),
        y: Math.max(34, Math.min(innerHeight - 34, rect.top + rect.height * .45)),
      };
      await moveSpider(spider, position, target, 1800);
      flashScan(rect, target);
      section.classList.add("p2-section-restored");
      position = target;
      await wait(Math.max(0, started + (index + 1) * 4000 - performance.now()));
    }
    const rest = shell.getBoundingClientRect();
    await moveSpider(spider, position, { x: rest.left + rest.width * .78, y: rest.top + 33 }, 1700);
    shell.classList.add("p2-console-stabilizing");
    await wait(Math.max(0, started + 20000 - performance.now()));
    shell.classList.remove("p2-reconstructing", "p2-console-stabilizing");
    sections.forEach(section => section.classList.remove("p2-section-restored"));
    spider.classList.remove("p2-rebuild-spider");
    attachSpider(shell, spider, 33);
    stage.remove();
    save("taken-over");
    loopInjectedLog();
    startSwarm(spider, save);
  }

  function createFakeViewer() {
    const host = document.createElement("div");
    host.className = "p2-decoy-viewer";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <link rel="stylesheet" href="../fixcorruption/style.css" />
      <link rel="stylesheet" href="../managedatabase/style.css" />
      <style>
        :host { --accent:#2ec4b6; --green:#7ef29a; --warning:#ffd166; --text:#e6f6ff; --muted:#8eb7c8;
          --panel:rgba(4, 17, 29, .94); display:grid; place-items:center; color:var(--text);
          font-family:"Courier New", Courier, monospace; }
        .grid { position:absolute; }
        .placeholder { max-height:100%; overflow:hidden; padding:clamp(16px, 3vh, 60px) clamp(18px, 5vw, 60px); }
        .run-button { pointer-events:none; }
      </style>
      <div class="grid" aria-hidden="true"></div>
      <main id="viewer-intro" class="placeholder">
        <div class="puzzle-number" aria-hidden="true">v2.0</div>
        <p class="eyebrow">HACKULEAN FILES</p>
        <h1>Database <span>Viewer</span></h1>
        <p class="status database-ready"><span aria-hidden="true"></span><strong>DATABASE READY</strong></p>
        <p class="message">Open the updated Database Viewer to review active collections, memory, and system health.</p>
        <button class="run-button" type="button" aria-disabled="true" tabindex="-1">Start</button>
      </main>`;
    host.inert = true;
    return host;
  }

  async function destroyFakeViewer(host, spider, from) {
    const viewer = host.shadowRoot.getElementById("viewer-intro");
    const rect = viewer.getBoundingClientRect();
    const strike = {
      x: Math.min(innerWidth - 34, rect.right - 16),
      y: Math.min(innerHeight - 34, rect.top + rect.height * .38),
    };
    await moveSpider(spider, from, strike, 650);
    if (!reducedMotion()) {
      flashScan(rect, strike);
      spider.animate([
        { transform: "none" },
        { transform: "translateX(-22px) rotate(-9deg)", offset: .3 },
        { transform: "none" },
      ], { duration: 380, easing: "ease-out" });
      await viewer.animate([
        { clipPath: "inset(0)", transform: "none" },
        { clipPath: "inset(0)", transform: "translateX(-15px)", offset: .14 },
        { clipPath: "polygon(0 0, 100% 0, 100% 34%, 56% 34%, 56% 60%, 91% 60%, 91% 100%, 0 100%)", transform: "translateX(9px)", offset: .32 },
        { clipPath: "polygon(0 23%, 82% 23%, 82% 40%, 100% 40%, 100% 68%, 32% 68%, 32% 81%, 0 81%)", transform: "translateX(-12px)", offset: .53 },
        { clipPath: "inset(43% 0 47%)", transform: "translateX(28px)", offset: .82 },
        { clipPath: "inset(51% 0 49%)", transform: "translateX(-18px)" },
      ], { duration: 1250, easing: "steps(1, end)", fill: "forwards" }).finished;
    }
    host.remove();
    return strike;
  }

  async function showDecoy(save) {
    document.body.classList.add("p2-finale-hidden");
    const stage = createStage("decoy");
    stage.innerHTML = `<div class="p2-decoy">
      <aside class="p2-secret-arrival p2-decoy-banner" role="status">
        <strong>PUZZLE 06</strong><span>MANAGE DATABASE // SYSTEM READY</span>
      </aside>
    </div>`;
    const viewer = createFakeViewer();
    stage.querySelector(".p2-decoy").append(viewer);
    const banner = stage.querySelector(".p2-decoy-banner");
    await wait(1500);
    banner.classList.add("p2-decoy-tinted");
    await wait(4300);
    banner.classList.add("p2-decoy-glitch");
    await wait(850);

    const origin = boxCenter(banner.getBoundingClientRect());
    const spider = createSpider();
    const emerged = { x: Math.min(innerWidth - 40, origin.x + 120), y: Math.min(innerHeight - 40, origin.y + 116) };
    stage.append(spider);
    const crawl = moveSpider(spider, origin, emerged, 1400);
    await wait(180);
    shatter(banner, stage, 14);
    banner.style.visibility = "hidden";
    await crawl;
    const strike = await destroyFakeViewer(viewer, spider, emerged);
    await reconstructInterface(stage, spider, strike, save);
  }

  window.HackuleanPuzzleTwoFinale = Object.freeze({ breakout, openPortal, showDecoy, restoreTakeover });
})();
