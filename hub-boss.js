import { fights, mountCombat } from "./hub-boss-combat.js?v=16";
import { optics, recoverCrates, spectrum } from "./hub-boss-games.js?v=1";
import { createBattleMusic } from "./hub-boss-music.js?v=2";

const checkpoint = "hackulean_puzzle09_boss";
const chapters = [
  { fight: 0 },
  { rest: "The first relay is down. Let the grid cool before handling the damaged signal." },
  { game: spectrum, title: "Separate the Signal", note: "Rebuild the white signal by tuning four harmonics. A successful alignment adds a point of integrity for the next fight." },
  { fight: 1 },
  { rest: "The impact has cleared. There are four signals still trapped in the web." },
  { game: optics, title: "Open the Four Exits", note: "Turn the mirrors so each numbered beam reaches its matching diamond. Mirror settings affect every beam at once." },
  { fight: 2 },
  { rest: "The rings are fading. Recover the three repair crates while the spider is stalled." },
  { game: recoverCrates, title: "Salvage the Repair Crates", note: "Push the three diamonds onto the marked docks. You can push one crate at a time, but you can’t pull. The starting tile is also a dock." },
  { fight: 3 },
  { rest: "The remaining relay is exposed. The spider is pulling every attack back into the grid." },
  { fight: 4 },
];

function load() {
  try {
    const state = JSON.parse(localStorage.getItem(checkpoint));
    if (Number.isInteger(state?.chapter) && state.chapter >= 0 && state.chapter <= chapters.length) return state;
  } catch (_) {}
  return { chapter: 0, draft: null, boost: 0 };
}

function scatterSpider(work, actor, point) {
  const svg = actor.querySelector("svg");
  const source = svg.querySelector("path").getAttribute("d").match(/M[^M]+/g);
  const parts = source.map((d, index) => ({ d, at: 1 + index % 4 * 2.25 + (index >= 4 ? .5 : 0) }));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 340;
  canvas.style.left = `${point.x}px`;
  canvas.style.top = `${point.y}px`;
  canvas.className = "hub-boss-disintegrate";
  canvas.setAttribute("aria-label", "The spider disintegrates from its legs inward.");
  const ctx = canvas.getContext("2d");
  work.append(canvas);
  const particles = [];
  function particle(x, y, at) {
    const angle = Math.atan2(y - 32, x - 32) + (Math.random() - .5) * 1.4;
    const speed = 28 + Math.random() * 100;
    particles.push({ x, y, at, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
      life: 2.4 + Math.random() * 4.1, size: .7 + Math.random() * 1.7 });
  }
  parts.forEach(part => {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", part.d);
    const length = path.getTotalLength();
    part.points = Array.from({ length: 65 }, (_, index) => {
      const { x, y } = path.getPointAtLength(length * index / 64);
      particle(x, y, part.at + (1 - index / 64) * 2.7);
      return { x, y };
    });
  });
  for (let index = 0; index < 410; index++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random());
    const head = index < 95;
    particle(32 + Math.cos(angle) * radius * (head ? 8 : 11),
      (head ? 18 : 36) + Math.sin(angle) * radius * (head ? 8 : 16), (head ? 11.5 : 13.6) + Math.random() * 4.2);
  }
  return new Promise(resolve => {
    let start;
    function render(now) {
      start ??= now;
      const time = (now - start) / 1000;
      ctx.clearRect(0, 0, 340, 340);
      ctx.save();
      ctx.translate(138, 138);
      ctx.strokeStyle = ctx.fillStyle = "#ff3434";
      ctx.shadowColor = "#e9344e";
      ctx.shadowBlur = 7;
      ctx.lineWidth = 3;
      for (const part of parts) {
        const remaining = Math.max(0, Math.min(1, (part.at + 2.7 - time) / 2.7));
        if (!remaining) continue;
        const step = remaining * 64;
        const index = Math.floor(step);
        const last = part.points[index];
        const next = part.points[Math.ceil(step)];
        const fraction = step - index;
        ctx.beginPath();
        for (let i = 0; i <= index; i++) ctx.lineTo(part.points[i].x, part.points[i].y);
        ctx.lineTo(last.x + (next.x - last.x) * fraction, last.y + (next.y - last.y) * fraction);
        ctx.stroke();
      }
      for (const [y, rx, ry, ends] of [[18, 8, 8, 15.7], [36, 11, 16, 17.8]]) {
        const remaining = Math.max(0, Math.min(1, (ends - time) / 4.2));
        ctx.beginPath();
        ctx.ellipse(32, y, rx * remaining, ry * remaining, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ff7190";
      ctx.shadowBlur = 3;
      for (const mote of particles) {
        const age = time - mote.at;
        if (age < 0 || age >= mote.life) continue;
        const progress = age / mote.life;
        ctx.globalAlpha = (1 - progress) * Math.min(1, (20 - time) / 2);
        ctx.fillRect(mote.x + mote.dx * progress, mote.y + mote.dy * progress, mote.size, mote.size);
      }
      ctx.restore();
      if (time < 20) requestAnimationFrame(render);
      else resolve(point);
    }
    requestAnimationFrame(render);
  });
}

export function mountBoss(layer, actor, finish, stopRoaming) {
  const state = load();
  const music = createBattleMusic();
  const scene = document.createElement("section");
  scene.className = "hub-boss";
  scene.innerHTML = `<div class="hub-boss-panel"><header><p class="hub-boss-chapter"></p>
    <h1 tabindex="-1"></h1><p class="hub-boss-note"></p></header>
    <div class="hub-boss-work"></div><p class="hub-boss-feedback" role="status"></p>
    <div class="hub-boss-controls"></div></div>`;
  layer.append(scene);
  const heading = scene.querySelector("h1");
  const chapter = scene.querySelector(".hub-boss-chapter");
  const note = scene.querySelector(".hub-boss-note");
  const work = scene.querySelector(".hub-boss-work");
  const controls = scene.querySelector(".hub-boss-controls");
  const feedback = scene.querySelector(".hub-boss-feedback");
  let events = new AbortController();

  function save() {
    try { localStorage.setItem(checkpoint, JSON.stringify(state)); } catch (_) {}
  }
  function message(text) { feedback.textContent = text; }
  function button(label, action) {
    const node = document.createElement("button");
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", action);
    controls.append(node);
    return node;
  }
  function advance() {
    state.chapter++;
    state.draft = null;
    save();
    render();
  }
  function render() {
    events.abort();
    events = new AbortController();
    work.replaceChildren();
    controls.replaceChildren();
    message("");
    chapter.textContent = `SPIDER FIGHT · ${Math.min(chapters.length, state.chapter + 1)} / ${chapters.length}`;
    const entry = chapters[state.chapter];
    if (!entry) {
      scene.classList.add("hub-boss-ending");
      heading.textContent = "The Spider Breaks";
      note.textContent = "The last relay has cut its connection to the grid.";
      music.setMode("victory");
      const point = {
        x: parseFloat(actor.style.left) || innerWidth / 2,
        y: parseFloat(actor.style.top) || innerHeight / 2,
      };
      void scatterSpider(work, actor, point).then(async origin => {
        await finish(origin);
        music.stop();
      });
      heading.focus();
      return;
    }
    if (entry.rest) {
      music.setMode("rest");
      heading.textContent = "Clear Channel";
      note.textContent = entry.rest;
      const next = button("Continue", () => { music.start(); advance(); });
      let left = 18;
      next.disabled = true;
      message(`Safe interval · ${left}s`);
      const timer = window.setInterval(() => {
        if (document.hidden) return;
        left--;
        if (left) message(`Safe interval · ${left}s`);
        else {
          window.clearInterval(timer);
          message("The grid is ready.");
          next.disabled = false;
        }
      }, 1000);
      events.signal.addEventListener("abort", () => window.clearInterval(timer), { once: true });
    } else if (entry.game) {
      music.setMode("puzzle");
      heading.textContent = entry.title;
      note.textContent = entry.note;
      entry.game({ work, controls, message, signal: events.signal, draft: state.draft, save: draft => {
        state.draft = draft;
        save();
      }, win() {
        state.boost = 1;
        advance();
      } });
    } else {
      const encounter = fights[entry.fight];
      music.setMode("rest");
      heading.textContent = encounter.name;
      note.textContent = encounter.prompt;
      button("Start fight", () => {
        music.start();
        music.setMode(entry.fight === fights.length - 1 ? "finale" : "combat");
        controls.replaceChildren();
        heading.focus();
        mountCombat({ work, controls, actor, message, fight: entry.fight, safe: state.boost, signal: events.signal,
          setPressure: value => music.setPressure(value),
          win() { state.boost = 0; advance(); },
          lose(reason) {
            render();
            message(reason ?? "The marker lost integrity. Retry this fight from its checkpoint.");
          } });
      });
    }
    if (!work.contains(document.activeElement)) heading.focus();
  }

  window.addEventListener("pagehide", () => {
    events.abort();
    music.stop();
  }, { once: true });
  const start = button("Begin the Final Battle", () => {
    music.start();
    stopRoaming();
    actor.hidden = true;
    scene.classList.remove("hub-boss-ready");
    render();
  });
  scene.classList.add("hub-boss-ready");
  chapter.textContent = "SPIDER FIGHT";
  heading.textContent = state.chapter ? "Resume the Final Battle" : "The Grid Is Still Alive";
  note.textContent = "The spider’s glow is gone. Take control of the grid before it recovers.";
  if (state.chapter) start.textContent = "Resume battle";
  return scene;
}
