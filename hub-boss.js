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

function scatterSpider(work, actor) {
  const svg = actor.querySelector("svg");
  const source = svg.querySelector("path").getAttribute("d").match(/M[^M]+/g);
  const parts = source.map((d, index) => ({ d, at: 1 + index * 1.35 }));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 340;
  canvas.className = "hub-boss-disintegrate";
  canvas.setAttribute("aria-label", "The spider disintegrates from its legs inward.");
  const ctx = canvas.getContext("2d");
  work.append(canvas);
  const particles = [];
  function particle(x, y, at) {
    particles.push({ x, y, at, dx: (Math.random() - .5) * 72, dy: (Math.random() - .65) * 68,
      life: 2.4 + Math.random() * 4.1, size: .25 + Math.random() * .8 });
  }
  parts.forEach(part => {
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", part.d);
    const length = path.getTotalLength();
    for (let index = 0; index < 55; index++) {
      const { x, y } = path.getPointAtLength(length * index / 55);
      particle(x, y, part.at + (1 - index / 55) * 1.5 + Math.random() * .6);
    }
    part.path = new Path2D(part.d);
  });
  for (let index = 0; index < 410; index++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random());
    const head = index < 95;
    particle(32 + Math.cos(angle) * radius * (head ? 8 : 11),
      (head ? 18 : 36) + Math.sin(angle) * radius * (head ? 8 : 16), 12.7 + Math.random() * 3.8);
  }
  return new Promise(resolve => {
    let start;
    function render(now) {
      start ??= now;
      const time = (now - start) / 1000;
      ctx.clearRect(0, 0, 340, 340);
      ctx.save();
      ctx.translate(42, 42);
      ctx.scale(4, 4);
      ctx.strokeStyle = ctx.fillStyle = "#ff4d70";
      ctx.lineWidth = 3;
      for (const part of parts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, (part.at + 2 - time) / 2));
        ctx.stroke(part.path);
      }
      const remaining = Math.max(0, Math.min(1, (16.5 - time) / 3.8));
      ctx.globalAlpha = remaining;
      ctx.beginPath();
      ctx.ellipse(32, 36, 11 * remaining, 16 * remaining, 0, 0, Math.PI * 2);
      ctx.ellipse(32, 18, 8 * remaining, 8 * remaining, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const mote of particles) {
        const age = time - mote.at;
        if (age < 0 || age >= mote.life) continue;
        const progress = age / mote.life;
        ctx.globalAlpha = (1 - progress) * Math.min(1, (20 - time) / 2);
        ctx.fillRect(mote.x + mote.dx * progress, mote.y + mote.dy * progress, mote.size, mote.size);
      }
      ctx.restore();
      if (time < 20) requestAnimationFrame(render);
      else resolve();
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
      heading.textContent = "The Spider Breaks";
      note.textContent = "The last relay has cut its connection to the grid.";
      music.setMode("victory");
      void scatterSpider(work, actor).then(() => {
        music.stop();
        finish();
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
