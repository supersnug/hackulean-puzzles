(() => {
  const key = "hackulean_puzzle09_hub_attack";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function save(phase) {
    try { localStorage.setItem(key, phase); } catch (_) {}
  }

  function read() {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function center(node) {
    const rect = node.getBoundingClientRect();
    return { x: rect.left + scrollX + rect.width / 2, y: rect.top + scrollY + rect.height / 2 };
  }

  function position(node, { x, y }) {
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
  }

  function spider(layer, point, glowing = false) {
    const actor = document.createElement("div");
    actor.className = "hub-attack-spider hk-spider-sprite";
    actor.classList.toggle("hk-spider-glowing", glowing);
    actor.setAttribute("aria-hidden", "true");
    actor.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    position(actor, point);
    layer.append(actor);
    return actor;
  }

  async function move(actor, from, to, duration, lift = 0) {
    if (!reducedMotion()) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      await actor.animate([
        { transform: "none" },
        { transform: `translate(${dx * .5}px, ${dy * .5 - lift}px)` },
        { transform: `translate(${dx}px, ${dy}px)` },
      ], { duration, easing: "ease-in-out" }).finished;
    }
    position(actor, to);
  }

  async function removeElement(node) {
    node.classList.add("hub-attack-breaking");
    let breakup;
    if (!reducedMotion()) {
      breakup = node.animate([
        { clipPath: "inset(0)", transform: "none" },
        { clipPath: "inset(5% 0 20%)", transform: "translateX(12px) skewX(-8deg)" },
        { clipPath: "inset(45% 0)", transform: "translateX(-14px) skewX(12deg)" },
        { clipPath: "inset(50% 0)", transform: "none" },
      ], { duration: 410, easing: "steps(2, end)", fill: "forwards" });
      await breakup.finished;
    }
    node.style.visibility = "hidden";
    breakup?.cancel();
  }

  async function escalateRed() {
    const red = window.HackuleanSecretRoot.flashInfectedHub;
    const duration = 10000;
    if (reducedMotion()) {
      await wait(duration);
    } else {
      const start = performance.now();
      while (performance.now() - start < duration) {
        const elapsed = performance.now() - start;
        const restore = red();
        await wait(125);
        restore();
        const remaining = duration - (performance.now() - start);
        if (remaining > 0) await wait(Math.min(remaining, 1950 - 1690 * elapsed / duration));
      }
    }
    return red();
  }

  const gridStep = 23;
  const tileCount = 12;
  const tileDirections = [
    [-1, -1], [0, -1], [1, -1],
    [-1, 0],           [1, 0],
    [-1, 1],  [0, 1],  [1, 1],
  ];
  const screenCenter = () => ({ x: innerWidth / 2, y: innerHeight / 2 });
  const withinScreen = (value, extent) => Math.max(32, Math.min(Math.max(32, extent - 32), value));

  async function roamSpider(actor, from, signal, duration = Infinity, lowerEdge = () => innerHeight - 32) {
    const end = performance.now() + duration;
    while (!signal.aborted && !reducedMotion() && performance.now() < end) {
      const to = {
        x: withinScreen(from.x + random(-innerWidth * .55, innerWidth * .55), innerWidth),
        y: Math.max(32, Math.min(lowerEdge(), from.y + random(-innerHeight * .55, innerHeight * .55))),
      };
      const travel = 950 + Math.hypot(to.x - from.x, to.y - from.y) * 5;
      await move(actor, from, to, Math.min(travel, Math.max(0, end - performance.now())));
      from = to;
    }
  }

  function snapToGrid(value, extent) {
    const last = Math.max(1, Math.floor((extent - gridStep / 2) / gridStep));
    return Math.max(1, Math.min(last, Math.round(value / gridStep))) * gridStep;
  }

  async function roamTile(tile, from, signal) {
    while (!signal.aborted && !reducedMotion()) {
      await wait(random(260, 620));
      if (signal.aborted || reducedMotion()) return;
      const x = snapToGrid(from.x, innerWidth);
      const y = snapToGrid(from.y, innerHeight);
      const neighbors = tileDirections.map(([dx, dy]) => ({ x: x + dx * gridStep, y: y + dy * gridStep }))
        .filter(point => point.x === snapToGrid(point.x, innerWidth) && point.y === snapToGrid(point.y, innerHeight));
      from = neighbors[Math.floor(Math.random() * neighbors.length)] ?? { x, y };
      position(tile, from);
    }
  }

  function spawnTile(layer, origin, signal) {
    const tile = document.createElement("div");
    tile.className = "hub-attack-loose-tile";
    layer.prepend(tile);
    position(tile, origin);
    if (!reducedMotion()) void roamTile(tile, origin, signal);
  }

  async function clearTiles(layer) {
    const tiles = [...layer.querySelectorAll(".hub-attack-loose-tile")];
    await Promise.all(tiles.map(async tile => {
      if (!reducedMotion()) {
        let x = parseFloat(tile.style.left);
        const y = parseFloat(tile.style.top);
        const direction = x < innerWidth / 2 ? -1 : 1;
        const edge = direction < 0 ? -gridStep : innerWidth + gridStep;
        const steps = Math.ceil(Math.abs(edge - x) / gridStep);
        const pace = Math.min(random(34, 59), 1400 / steps);
        await wait(random(0, 180));
        for (let step = 0; step < steps; step++) {
          x += direction * gridStep;
          position(tile, { x, y });
          await wait(pace);
        }
      }
      tile.remove();
    }));
  }

  async function reverseShockwave(layer) {
    const wave = document.createElement("div");
    wave.className = "hub-attack-reverse-wave";
    layer.append(wave);
    if (reducedMotion()) {
      await wait(650);
    } else {
      const diameter = `${Math.ceil(Math.hypot(innerWidth, innerHeight)) + 8}px`;
      await wave.animate([
        { width: diameter, height: diameter, opacity: .65 },
        { width: "6px", height: "6px", opacity: 1 },
      ], { duration: 1700, easing: "ease-in", fill: "forwards" }).finished;
    }
    wave.remove();
  }

  async function changeSpider(actor, layer, signal) {
    const duration = 10000;
    actor.classList.add("hub-attack-draining");
    actor.classList.remove("hk-spider-glowing");
    const finished = wait(duration);
    for (let index = 0; index < tileCount && !signal.aborted; index++) {
      const { x, y } = center(actor);
      spawnTile(layer, { x: snapToGrid(x, innerWidth), y: snapToGrid(y + 40, innerHeight) }, signal);
      if (index + 1 < tileCount) await wait(duration / tileCount);
    }
    await finished;
    actor.classList.remove("hub-attack-draining");
  }

  async function restoreHub(shell, layer, point, restoreAttack) {
    const sceneStyle = getComputedStyle(document.body);
    const veil = document.createElement("div");
    veil.className = "hub-attack-restoring-grid";
    veil.setAttribute("aria-hidden", "true");
    veil.style.backgroundImage = sceneStyle.backgroundImage;
    veil.style.backgroundSize = sceneStyle.backgroundSize;
    veil.style.setProperty("--hub-restore-x", `${point.x}px`);
    veil.style.setProperty("--hub-restore-y", `${point.y}px`);
    layer.replaceChildren(veil);
    restoreAttack?.();
    for (const node of shell.querySelectorAll(".hub-attack-breaking")) {
      node.classList.remove("hub-attack-breaking");
      node.style.removeProperty("visibility");
    }
    save("complete");
    document.body.classList.remove("hub-attack-grid-only");
    shell.inert = true;
    shell.hidden = false;
    document.dispatchEvent(new Event("hackulean:spider-fight-cleared"));
    if (!reducedMotion()) {
      const radius = Math.hypot(Math.max(point.x, innerWidth - point.x), Math.max(point.y, innerHeight - point.y));
      await veil.animate([
        { "--hub-restore-radius": "0px" },
        { "--hub-restore-radius": `${radius + 28}px` },
      ], { duration: 2100, easing: "ease-in-out", fill: "forwards" }).finished;
    }
    layer.remove();
    document.documentElement.classList.remove("hub-attack-no-scroll");
    shell.inert = false;
    (shell.querySelector(".secret-replay-button") ?? document.querySelector(".secret-replay-exit"))?.focus({ preventScroll: true });
  }

  async function showGrid(shell, layer, leader, settled = false, restoreAttack) {
    document.body.classList.add("hub-attack-grid-only");
    document.documentElement.classList.add("hub-attack-no-scroll");
    shell.hidden = true;
    window.scrollTo({ top: 0, behavior: "instant" });
    const point = leader ? center(leader) : screenCenter();
    const actor = leader ?? spider(layer, point, !settled);
    actor.classList.add("hub-attack-roaming");
    position(actor, { x: withinScreen(point.x, innerWidth), y: withinScreen(point.y, innerHeight) });
    const events = new AbortController();
    const { signal } = events;
    const tileEvents = new AbortController();
    window.addEventListener("pagehide", () => {
      events.abort();
      tileEvents.abort();
    }, { once: true });
    if (!settled) {
      if (reducedMotion()) await wait(10000);
      else await roamSpider(actor, center(actor), signal, 10000);
      if (signal.aborted) return;
      await move(actor, center(actor), screenCenter(), 1150);
      if (signal.aborted) return;
      await reverseShockwave(layer);
      if (signal.aborted) return;
      await changeSpider(actor, layer, tileEvents.signal);
      if (signal.aborted) return;
      save("aftershock");
    }
    tileEvents.abort();
    const [{ mountBoss }] = await Promise.all([import("./hub-boss.js?v=22"), clearTiles(layer)]);
    if (signal.aborted) return;
    layer.removeAttribute("aria-hidden");
    const intro = mountBoss(layer, actor, point => restoreHub(shell, layer, point, restoreAttack), () => events.abort());
    const lowerEdge = () => intro.getBoundingClientRect().top - 36;
    const start = center(actor);
    start.y = Math.max(32, Math.min(lowerEdge(), start.y));
    position(actor, start);
    if (!reducedMotion()) void roamSpider(actor, start, signal, Infinity, lowerEdge);
  }

  function makeLayer() {
    const layer = document.createElement("div");
    layer.className = "hub-attack-swarm";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    return layer;
  }

  async function attack(shell, card) {
    save("started");
    shell.inert = true;
    card.classList.add("hub-attack-trigger");
    const title = card.querySelector(".puzzle-title");
    const originalTitle = title.textContent;
    title.textContent = "SPIDER ATTACK";
    window.HackuleanSpiderFinale.glitchPuzzleCard(card);
    await wait(3000);
    const layer = makeLayer();
    const origin = center(card.querySelector(".icon-frame"));
    const cards = [...shell.querySelectorAll(".puzzle-card")];
    const pairs = cards.map((target, rank) => [-1, 1].map(side => {
      const actor = spider(layer, origin);
      const angle = Math.PI * 2 * (rank * 2 + (side > 0 ? 1 : 0)) / (cards.length * 2);
      const point = {
        x: Math.max(32, Math.min(innerWidth - 32, origin.x + Math.cos(angle) * random(100, 290))),
        y: origin.y + Math.sin(angle) * random(125, 240),
      };
      void move(actor, origin, point, random(490, 740), 105);
      return { actor, point, side };
    }));

    const restoreRed = await escalateRed();
    window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" });
    if (!reducedMotion()) await wait(1000);
    const icon = shell.querySelector("#stage-widget-icon");
    const reveal = center(icon);
    const leader = spider(layer, reveal, true);
    leader.style.visibility = "hidden";
    await removeElement(icon);
    leader.style.visibility = "visible";
    await wait(500);

    await Promise.all(cards.map(async (target, index) => {
      await wait(index * 245);
      const centerPoint = center(target);
      await Promise.all(pairs[index].map(async spider => {
        const target = { x: centerPoint.x + spider.side * 48, y: centerPoint.y };
        await move(spider.actor, spider.point, target, 680, 58);
        spider.point = target;
      }));
      await removeElement(target);
    }));
    await Promise.all(pairs.flat().map(async ({ actor, point, side }) => {
      await move(actor, point, {
        x: side < 0 ? -48 : innerWidth + 48,
        y: point.y + random(-46, 46),
      }, random(760, 1260));
      actor.remove();
    }));

    let from = reveal;
    for (const selector of [".stage-widget", ".masthead", ".list"]) {
      const element = shell.querySelector(selector);
      const to = center(element);
      if (selector === ".list") to.y = element.getBoundingClientRect().top + scrollY + 34;
      await move(leader, from, to, 550, 32);
      await removeElement(element);
      from = to;
    }
    save("grid");
    void showGrid(shell, layer, leader, false, () => {
      restoreRed();
      card.classList.remove("hub-attack-trigger");
      title.textContent = originalTitle;
    });
  }

  function mount(stopGlitches) {
    const shell = document.querySelector(".shell");
    const card = shell.querySelector('[data-puzzle-id="09-knowledge-test"]');
    const phase = read();
    if (phase === "complete") {
      window.HackuleanSecretReplay.show(shell);
      return true;
    }
    if (phase === "grid" || phase === "aftershock") {
      void showGrid(shell, makeLayer(), null, phase === "aftershock");
      return true;
    }
    if (phase === "started") {
      card.scrollIntoView({ block: "center", behavior: "instant" });
      void attack(shell, card);
      return true;
    }
    card.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      stopGlitches();
      void attack(shell, card);
    }, { once: true });
    return false;
  }

  window.HackuleanHubAttack = Object.freeze({ mount, isComplete: () => read() === "complete" });
})();
