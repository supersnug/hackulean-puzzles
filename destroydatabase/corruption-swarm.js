(() => {
  const swarmKey = "hackulean_puzzle02_swarm_positions";
  const duration = 10000;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  function createLayer(phase) {
    const layer = document.createElement("div");
    layer.className = "p2-swarm-stage";
    layer.dataset.phase = phase;
    document.body.append(layer);
    return layer;
  }

  function positions() {
    return [[.14, .16], [.84, .16], [.13, .58], [.86, .64], [.5, .83]]
      .map(([x, y]) => [x + random(-.045, .045), y + random(-.045, .045)]);
  }

  function keepOnscreen(spider, [x, y]) {
    spider.style.left = `clamp(32px, ${x * 100}%, calc(100% - 32px))`;
    spider.style.top = `clamp(32px, ${y * 100}%, calc(100% - 32px))`;
  }

  function addSpider(layer, createSpider) {
    const spider = createSpider();
    spider.classList.add("p2-spawned-spider");
    layer.append(spider);
    return spider;
  }

  async function roam(spider, position, moveSpider) {
    const stopAt = performance.now() + duration;
    while (performance.now() < stopAt) {
      const remaining = stopAt - performance.now();
      const leg = Math.min(remaining, random(830, 1350));
      const next = remaining <= leg ? { x: innerWidth * random(.39, .61), y: innerHeight * random(.32, .46) } :
        { x: random(40, Math.max(40, innerWidth - 40)), y: random(40, Math.max(40, innerHeight - 40)) };
      await Promise.all([moveSpider(spider, position, next, leg), wait(leg)]);
      position = next;
    }
    return position;
  }

  function fireLasers(layer, target, animate) {
    const log = document.getElementById("management-log-entries");
    const initialBounds = log.getBoundingClientRect();
    if (initialBounds.top + 66 > innerHeight) {
      window.scrollBy({ top: initialBounds.top + 92 - innerHeight, behavior: "instant" });
    }
    const firing = document.createElement("div");
    firing.className = "p2-log-volley";
    firing.setAttribute("aria-hidden", "true");
    layer.append(firing);
    let shot = 0;

    function shoot() {
      const bounds = log.getBoundingClientRect();
      const top = Math.max(0, bounds.top);
      const bottom = Math.min(innerHeight, bounds.bottom);
      const rows = [...log.children].filter(row => {
        const rect = row.getBoundingClientRect();
        return rect.top >= top && rect.bottom <= bottom;
      });
      if (!rows.length) return;
      const row = rows[shot++ % rows.length];
      const text = document.createRange();
      text.selectNodeContents(row);
      const ink = text.getBoundingClientRect();
      const x = ink.left + Math.min(95, ink.width * .45);
      const y = clamp(ink.top + Math.min(ink.height, 16) / 2, top + 1, bottom - 1);
      if (animate) row.animate([{ color: "#fff", textShadow: "0 0 9px #ff677f" }, {}], { duration: 185 });
      window.HackuleanLaserPulse.fire(firing, { x, y }, target);
    }

    shoot();
    const timer = setInterval(shoot, 430);
    return () => {
      clearInterval(timer);
      firing.remove();
    };
  }

  async function spawnSpiders(layer, target, points, createSpider, moveSpider) {
    await wait(1900);
    const motions = [];
    for (const [index, point] of points.entries()) {
      const spider = addSpider(layer, createSpider);
      spider.classList.add("p2-spawn-crawling");
      const next = { x: clamp(point[0] * innerWidth, 32, innerWidth - 32), y: clamp(point[1] * innerHeight, 32, innerHeight - 32) };
      motions.push(moveSpider(spider, target, next, 1050).then(() => {
        spider.classList.remove("p2-spawn-crawling");
        keepOnscreen(spider, point);
      }));
      if (index < points.length - 1) await wait(1450);
    }
    await Promise.all(motions);
  }

  async function lightCommands(layer, spider, position, moveSpider, animate) {
    const box = document.querySelector(".management-commands-box");
    let rect = box.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) {
      box.scrollIntoView({ block: "center", behavior: "instant" });
      rect = box.getBoundingClientRect();
    }
    await moveSpider(spider, position, {
      x: rect.left + rect.width / 2,
      y: clamp(rect.top + 43, 36, innerHeight - 36),
    }, 1150);
    const commands = [...box.querySelectorAll(".command-button")];
    const pending = [...commands];
    while (pending.length) {
      const [button] = pending.splice(Math.floor(Math.random() * pending.length), 1);
      button.classList.add("p2-command-lit");
      await wait(255);
    }

    const cover = document.createElement("div");
    cover.className = "p2-command-whiteout";
    cover.setAttribute("aria-hidden", "true");
    layer.append(cover);
    const align = () => {
      const bounds = box.getBoundingClientRect();
      cover.style.left = `${bounds.left}px`;
      cover.style.top = `${bounds.top}px`;
      cover.style.width = `${bounds.width}px`;
      cover.style.height = `${bounds.height}px`;
    };
    align();
    window.addEventListener("scroll", align, { passive: true });
    window.addEventListener("resize", align);
    if (animate) await cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, fill: "both" }).finished;
    await wait(3200);
    spider.remove();
    commands.forEach(button => button.classList.remove("p2-command-lit"));
    if (animate) await cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, fill: "forwards" }).finished;
    cover.remove();
    window.removeEventListener("scroll", align);
    window.removeEventListener("resize", align);
  }

  function interfaceEdits() {
    const status = document.querySelector(".management-status-box");
    const edits = [
      [document.querySelector(".management-title"), "DATABASE OVERRIDDEN"],
      [status.querySelector(".management-label"), "NODE STATUS"],
      [document.getElementById("connection-state"), "Hijacked"],
      [document.getElementById("monitoring-state"), "Monitoring Seized"],
    ].map(([node, text]) => ({ node, apply: () => { node.textContent = text; } }));

    const channel = document.createElement("span");
    channel.className = "p2-swarm-channel";
    channel.style.visibility = "hidden";
    channel.textContent = "SPIDER RELAY";
    status.append(channel);
    edits.push({ node: channel, apply: () => channel.style.removeProperty("visibility") });
    return edits;
  }

  async function alterInterface(layer, points, moveSpider) {
    const edits = interfaceEdits();
    const spiders = [...layer.querySelectorAll(".p2-spawned-spider")];
    const top = edits[0].node.getBoundingClientRect();
    if (top.top < 0 || top.bottom > innerHeight) window.scrollTo({ top: 0, behavior: "instant" });
    layer.dataset.phase = "altering-interface";
    const begin = performance.now();
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [index, { node, apply }] of edits.entries()) {
      const spider = spiders[index];
      const homeBox = spider.getBoundingClientRect();
      const home = { x: homeBox.left + homeBox.width / 2, y: homeBox.top + homeBox.height / 2 };
      const text = document.createRange();
      text.selectNodeContents(node);
      const bounds = text.getBoundingClientRect();
      const target = {
        x: clamp(home.x < bounds.left + bounds.width / 2 ? bounds.left + 8 : bounds.right - 8, 34, innerWidth - 34),
        y: clamp(bounds.top + bounds.height / 2, 34, innerHeight - 34),
      };
      spider.classList.add("p2-spawn-crawling");
      await Promise.all([moveSpider(spider, home, target, 670), wait(670)]);
      apply();
      if (animate) {
        node.animate([
          { transform: "translateX(-6px)", clipPath: "inset(32% 0 32%)" },
          { transform: "translateX(5px)", clipPath: "inset(8% 0 4%)", offset: .24 },
          { transform: "translateX(-2px)", clipPath: "inset(0 0 23%)", offset: .46 },
          { transform: "none", clipPath: "inset(0)" },
        ], { duration: 640, easing: "steps(1, end)" });
      }
      await wait(290);
      await Promise.all([moveSpider(spider, target, home, 700), wait(700)]);
      spider.classList.remove("p2-spawn-crawling");
      keepOnscreen(spider, points[index]);
      await wait(Math.max(0, begin + (index + 1) * 2000 - performance.now()));
    }
    layer.dataset.phase = "settled";
  }

  async function start({ spider, createSpider, moveSpider, save }) {
    const bounds = spider.getBoundingClientRect();
    const startAt = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    const layer = createLayer("roaming");
    layer.append(spider);
    spider.classList.add("p2-swarm-original");
    spider.style.left = `${startAt.x}px`;
    spider.style.top = `${startAt.y}px`;
    const target = await roam(spider, startAt, moveSpider);

    layer.dataset.phase = "lasers";
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stopLasers = fireLasers(layer, target, animate);
    const points = positions();
    const growth = animate ? spider.animate([{ scale: 1 }, { scale: 2.8 }], { duration, fill: "forwards" }) : null;
    await Promise.all([growth?.finished ?? wait(duration), spawnSpiders(layer, target, points, createSpider, moveSpider)]);
    stopLasers();

    layer.dataset.phase = "charging-commands";
    if (animate) {
      growth.cancel();
      await spider.animate([{ scale: 2.8 }, { scale: 1 }], { duration: 380, easing: "ease-in", fill: "forwards" }).finished;
    }
    spider.classList.add("hk-spider-glowing");
    await lightCommands(layer, spider, target, moveSpider, animate);
    try { localStorage.setItem(swarmKey, JSON.stringify(points)); } catch (_) {}
    save("swarm");
    await alterInterface(layer, points, moveSpider);
    save("swarm-altered");
    window.HackuleanPuzzleTwoEditor.start(layer, save);
  }

  async function restore({ createSpider, moveSpider, save, phase }) {
    if (phase === "root-link") {
      interfaceEdits().forEach(edit => edit.apply());
      window.HackuleanPuzzleTwoEditor.titleLink();
      return;
    }
    let points;
    try { points = JSON.parse(localStorage.getItem(swarmKey)); } catch (_) {}
    if (!Array.isArray(points) || points.length !== 5 || !points.every(point =>
      Array.isArray(point) && point.length === 2 && point.every(value => Number.isFinite(value) && value >= 0 && value <= 1)
    )) points = positions();
    const layer = createLayer("settled");
    for (const point of points) keepOnscreen(addSpider(layer, createSpider), point);
    if (phase === "swarm-altered") {
      interfaceEdits().forEach(edit => edit.apply());
    } else {
      await alterInterface(layer, points, moveSpider);
      save("swarm-altered");
    }
    window.HackuleanPuzzleTwoEditor.start(layer, save);
  }

  window.HackuleanPuzzleTwoSwarm = Object.freeze({ start, restore });
})();
