const cellSize = 23;
const firstLine = cellSize / 2;
const marker = 4;
const warningTime = 1.2;
const sweepTime = 1.35;
const standardSlot = 3.35;
const ringGap = 3;
const firstRingRadius = ringGap + 2;
const centerLimit = 3;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const fights = [
  { name: "Crossfire", prompt: "Watch the marked rows and columns. When the relay turns white, overlap it and send a pulse.", period: 20, goal: 10 },
  { name: "Pounce", prompt: "A warning box marks each sweep. The spider runs to one side, then crosses the box. Move clear of the red tiles as it passes.", period: 19, goal: 12 },
  { name: "Web Rings", prompt: "Broken rings expand from the spider until they leave the screen. Move through the gaps and watch for overlapping rings.", period: 22, goal: 11 },
  { name: "Fracture", prompt: "Cracks spread along diagonals. A second crack may cut off your first escape route.", period: 22, goal: 12 },
  { name: "Last Signal", prompt: "The spider cycles through every attack. Follow the warnings and keep the relay in reach.", period: 19, goal: 15 },
];

const relays = [
  { x: 5, y: 4 }, { x: 27, y: 18 }, { x: 26, y: 5 }, { x: 6, y: 18 },
  { x: 15, y: 4 }, { x: 19, y: 19 }, { x: 7, y: 10 }, { x: 27, y: 11 },
];

function threatened(kind, x, y, target, phase) {
  const dx = x - target.x;
  const dy = y - target.y;
  switch (kind) {
    case 0:
      return phase % 2 === 0 ? Math.abs(dx) <= 1 || Math.abs(dy) <= 1
        : Math.abs(dx - 5) <= 1 || Math.abs(dy + 4) <= 1;
    default:
      return Math.abs(dx + (phase % 2 ? dy : -dy)) <= 1 ||
        (phase % 3 === 2 && Math.abs(dx + dy - 8) <= 1);
  }
}

function sweepBox(target, start, columns, rows, reverse) {
  const left = clamp(target.x - 4, 0, Math.max(0, columns - 9));
  const top = clamp(target.y - 4, 0, Math.max(0, rows - 9));
  const right = Math.min(left + 8, columns - 1);
  const bottom = Math.min(top + 8, rows - 1);
  const y = (top + bottom) / 2;
  return {
    left, right, top, bottom, start: { ...start },
    entry: { x: reverse ? right : left, y },
    exit: { x: reverse ? left : right, y },
  };
}

function interpolate(from, to, amount) {
  return { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount };
}

function sweepPosition(box, time) {
  if (time < warningTime) {
    const progress = clamp((time - .52) / (warningTime - .52), 0, 1);
    return interpolate(box.start, box.entry, progress ** 2 * (3 - 2 * progress));
  }
  return interpolate(box.entry, box.exit, Math.min(1, (time - warningTime) / sweepTime));
}

function attackAt(fight, cycle, offset, cutoff) {
  const phase = Math.floor(offset / standardSlot);
  const step = offset % standardSlot;
  const kind = fight === 4 ? (cycle + phase) % 4 : fight;
  if (kind === 1 && phase * standardSlot + warningTime + sweepTime > cutoff) return null;
  return { kind, phase, step };
}

function ringBand(ring, radius, x, y) {
  const distance = Math.max(Math.abs(x - ring.center.x), Math.abs(y - ring.center.y));
  const inner = Math.floor(radius);
  return distance >= inner && distance < inner + 2;
}

function onRing(ring, radius, x, y) {
  const dx = Math.abs(x - ring.center.x);
  const dy = Math.abs(y - ring.center.y);
  const gap = ring.verticalGap ? dx <= ringGap : dy <= ringGap;
  return !gap && ringBand(ring, radius, x, y);
}

function markerDistances(player, center) {
  const left = player.x;
  const right = player.x + marker - 1;
  const top = player.y;
  const bottom = player.y + marker - 1;
  return {
    near: Math.max(left - center.x, center.x - right, top - center.y, center.y - bottom, 0),
    far: Math.max(Math.abs(left - center.x), Math.abs(right - center.x),
      Math.abs(top - center.y), Math.abs(bottom - center.y)),
  };
}

function crossesGap(player, ring) {
  const start = ring.verticalGap ? player.x : player.y;
  const axis = ring.verticalGap ? ring.center.x : ring.center.y;
  const { near, far } = markerDistances(player, ring.center);
  const band = Math.floor(ring.radius);
  return start >= axis - ringGap && start + marker - 1 <= axis + ringGap &&
    near < band + 2 && far >= band;
}

export function mountCombat({ work, controls, actor, message, win, lose, signal, fight, safe, setPressure }) {
  const rules = fights[fight];
  const scene = work.closest(".hub-boss");
  scene.classList.add("hub-boss-fighting");
  actor.hidden = false;
  const canvas = document.createElement("canvas");
  canvas.className = "hub-boss-board";
  canvas.setAttribute("aria-label", "Battle grid. Move with arrows, WASD, or ESDF. Send a pulse with Space.");
  const ctx = canvas.getContext("2d");
  const player = { x: 0, y: 0 };
  const middle = { x: 0, y: 0 };
  let columns, rows, top, scale, viewport;
  const pressed = new Set();
  const movement = window.HackuleanMovementKeys;
  const diagonals = { home: [-1, -1], pageup: [1, -1], end: [-1, 1], pagedown: [1, 1] };
  const offsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const direction = key => diagonals[key] ?? offsets[movement.direction(key)];
  let elapsed = 0;
  let previous;
  let nextMove = 0;
  let beat = -1;
  let strike = -1;
  let target;
  let boss;
  let box;
  let rings = [];
  let queuedRing;
  let centeredRings = 0;
  let shockwave;
  let hits = 0;
  let health = 5 + safe;
  let lastHurt = -Infinity;
  let countered = false;
  let waiting = false;
  let frame;
  let boardState;
  let pressure;

  function pointer(x, y) {
    player.x = clamp(player.x + x, 0, columns - marker);
    player.y = clamp(player.y + y, 0, rows - marker);
  }

  function counter() {
    if (waiting || shockwave || !boardState) return;
    const { open, relay } = boardState;
    if (!open || countered) {
      message("Wait for the relay to turn white.");
      return;
    }
    if (relay.x < player.x || relay.x >= player.x + marker ||
        relay.y < player.y || relay.y >= player.y + marker) {
      message("Move your marker over the white relay.");
      return;
    }
    hits++;
    countered = true;
    message(hits === rules.goal ? "Relay broken." : "Counterpulse landed.");
    updateStatus();
    if (hits === rules.goal) {
      waiting = true;
      win();
    }
  }

  const status = document.createElement("p");
  status.className = "hub-boss-vitals";
  function updateStatus() {
    status.textContent = `Integrity ${health} / ${5 + safe} · Counterpulses ${hits} / ${rules.goal}`;
  }
  updateStatus();
  const pad = document.createElement("div");
  pad.className = "hub-boss-pad";
  function button(label, action) {
    const node = document.createElement("button");
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", action);
    pad.append(node);
  }
  for (const [label, x, y] of [
    ["↖", -1, -1], ["↑", 0, -1], ["↗", 1, -1], ["←", -1, 0], ["Pulse", 0, 0],
    ["→", 1, 0], ["↙", -1, 1], ["↓", 0, 1], ["↘", 1, 1],
  ]) button(label, x || y ? () => pointer(x, y) : counter);
  work.append(status, canvas);
  controls.append(pad);

  function sizeGrid() {
    const header = scene.querySelector("header").getBoundingClientRect();
    const bottom = Math.min(pad.getBoundingClientRect().top, status.getBoundingClientRect().top);
    top = firstLine + Math.ceil((header.bottom + 8 - firstLine) / cellSize) * cellSize;
    columns = Math.max(marker, Math.floor((innerWidth - firstLine) / cellSize));
    rows = Math.max(marker, Math.floor((bottom - 6 - top) / cellSize));
    middle.x = Math.floor(columns / 2);
    middle.y = Math.floor((rows - 1) / 2);
    pointer(0, 0);
    scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * scale);
    canvas.height = Math.round(innerHeight * scale);
    viewport = {
      left: -1,
      right: Math.ceil((innerWidth - firstLine) / cellSize) - 1,
      top: Math.floor(-top / cellSize),
      bottom: Math.ceil((innerHeight - top) / cellSize) - 1,
    };
  }

  sizeGrid();
  player.x = clamp(middle.x - 2, 0, columns - marker);
  player.y = rows - marker;
  target = middle;
  boss = { ...middle };
  window.addEventListener("resize", sizeGrid, { signal });
  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.code === "Space" && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      if (!event.repeat) counter();
      return;
    }
    const key = movement.key(event);
    if (!movement.read(event, key) && !diagonals[key]) return;
    event.preventDefault();
    pressed.add(key);
  }, { signal });
  window.addEventListener("keyup", event => pressed.delete(movement.key(event)), { signal });
  window.addEventListener("blur", () => pressed.clear(), { signal });
  document.addEventListener("visibilitychange", () => { previous = undefined; pressed.clear(); }, { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    scene.classList.remove("hub-boss-fighting");
    actor.hidden = true;
  }, { once: true });

  function outerRadius({ x, y }) {
    return Math.max(x - viewport.left, viewport.right - x, y - viewport.top, viewport.bottom - y) + 2;
  }

  function draw(state, now) {
    const { active, warning, open, relay, threat, box: sweep, ringWarning } = state;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(cellSize * scale, 0, 0, cellSize * scale, firstLine * scale, top * scale);
    if (active || (warning && !sweep)) {
      ctx.fillStyle = active ? "#de365fc9" : "#a95c5694";
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        if (threat(x, y)) ctx.fillRect(x + .05, y + .05, .9, .9);
      }
    }
    if (sweep && (active || warning)) {
      const { left, top: upper, right, bottom } = sweep;
      const width = right - left + 1;
      const height = bottom - upper + 1;
      ctx.strokeStyle = active ? "#ff5275" : "#ffc36a";
      ctx.lineWidth = .13;
      ctx.strokeRect(left + .08, upper + .08, width - .16, height - .16);
      if (warning) {
        ctx.fillStyle = "#ffbc5d38";
        ctx.fillRect(left, upper, width, height);
        ctx.fillStyle = "#fff2cb";
        ctx.font = "bold .55px monospace";
        ctx.textAlign = "center";
        ctx.fillText("WARNING", left + width / 2, upper + .7, width - .5);
      }
    }
    if (ringWarning || rings.length) {
      for (let y = viewport.top; y <= viewport.bottom; y++) {
        for (let x = viewport.left; x <= viewport.right; x++) {
          if (rings.some(ring => onRing(ring, ring.radius, x, y))) {
            ctx.fillStyle = "#de365fc9";
          } else if (ringWarning && onRing(ringWarning, firstRingRadius, x, y)) {
            ctx.fillStyle = "#aa744ad6";
          } else continue;
          ctx.fillRect(x + .05, y + .05, .9, .9);
        }
      }
    }
    ctx.fillStyle = open && !countered ? "#fff0ef" : "#97576c";
    ctx.fillRect(relay.x + .08, relay.y + .08, .84, .84);
    if (health > 0) {
      ctx.fillStyle = now - lastHurt < .7 ? "#ffa4aa" : "#81e9e2";
      ctx.strokeStyle = ctx.fillStyle;
      ctx.globalAlpha = .35;
      ctx.fillRect(player.x, player.y, marker, marker);
      ctx.globalAlpha = 1;
      ctx.lineWidth = .14;
      ctx.strokeRect(player.x + .06, player.y + .06, marker - .12, marker - .12);
    }
    actor.style.left = `${firstLine + (boss.x + .5) * cellSize}px`;
    actor.style.top = `${top + (boss.y + .5) * cellSize}px`;
  }

  function drawShockwave() {
    const time = elapsed - shockwave.started;
    const { x, y } = shockwave.center;
    const edge = outerRadius(shockwave.center);
    const maxRadius = Math.SQRT2 * edge;
    const radius = Math.max(.2, (time - .2) / .85 * maxRadius);
    const dx = Math.max(player.x - x - .5, x + .5 - player.x - marker, 0);
    const dy = Math.max(player.y - y - .5, y + .5 - player.y - marker, 0);
    if (health && time >= .2 && radius >= Math.hypot(dx, dy)) {
      health = 0;
      updateStatus();
    }
    draw({ ...boardState, active: false, warning: false, open: false, box: null, ringWarning: null }, elapsed);
    ctx.beginPath();
    ctx.arc(x + .5, y + .5, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = "#ffe4eb";
    ctx.lineWidth = .32;
    ctx.stroke();
    if (time >= 1.12) lose("Play the game correctly!");
    else if (!signal.aborted) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (previous !== undefined) elapsed += Math.min(.1, (now - previous) / 1000);
    previous = now;
    if (elapsed >= nextMove && pressed.size) {
      let x = 0;
      let y = 0;
      for (const key of pressed) {
        const offset = direction(key);
        if (!offset) continue;
        x += offset[0];
        y += offset[1];
      }
      pointer(Math.sign(x), Math.sign(y));
      nextMove = elapsed + .095;
    }
    if (shockwave) {
      drawShockwave();
      return;
    }
    const cycle = Math.floor(elapsed / rules.period);
    const offset = elapsed % rules.period;
    const cutoff = rules.period - 5;
    const open = offset >= cutoff;
    const attack = open ? null : attackAt(fight, cycle, offset, cutoff);
    const { phase, kind, step } = attack ?? {};
    const intensity = (open ? .68 : .86) + Math.floor(hits / 3) * .055;
    if (intensity !== pressure) {
      pressure = intensity;
      setPressure(pressure);
    }
    const active = Boolean(attack) && kind !== 2 && step >= warningTime && step < (kind === 1 ? warningTime + sweepTime : 2.55);
    const warning = Boolean(attack) && kind !== 2 && step < warningTime;
    for (const ring of rings) {
      ring.radius = firstRingRadius + (elapsed - ring.started) * ring.speed;
      ring.usedGap ||= crossesGap(player, ring);
    }
    while (rings.length && rings[0].radius >= outerRadius(rings[0].center)) {
      const ring = rings.shift();
      centeredRings = ring.startedInside && !ring.usedGap && !ring.touched ? centeredRings + 1 : 0;
      if (centeredRings === centerLimit) {
        shockwave = { center: { ...middle }, started: elapsed };
        rings = [];
        queuedRing = null;
        boss = { ...middle };
        drawShockwave();
        return;
      }
    }
    if (cycle !== beat) {
      beat = cycle;
      countered = false;
      strike = -1;
      message("Read the grid. A relay opens after the attack.");
    }
    if (attack && phase !== strike) {
      strike = phase;
      target = kind === 2 ? middle : { x: player.x + 2, y: player.y + 2 };
      box = kind === 1 ? sweepBox(target, boss, columns, rows, (cycle + phase) % 2 === 1) : null;
      const edge = outerRadius(middle);
      const speed = Math.max(8, edge / 7);
      const remaining = cutoff - offset;
      queuedRing = kind === 2 && remaining >= warningTime + (edge - firstRingRadius) / speed &&
        (!rings.length || rings.at(-1).radius >= 14)
        ? { center: { ...middle }, verticalGap: (cycle + phase) % 2 === 0, speed }
        : null;
    }
    if (!attack || kind !== 2) queuedRing = null;
    if (queuedRing && step >= warningTime) {
      rings.push({
        ...queuedRing, radius: firstRingRadius, started: elapsed,
        startedInside: markerDistances(player, queuedRing.center).far < firstRingRadius,
        usedGap: false, touched: false,
      });
      queuedRing = null;
    }
    if (!attack) box = null;
    boss = box ? sweepPosition(box, step) : interpolate(boss, middle, .095);
    const anchor = relays[(cycle * 3 + fight) % relays.length];
    const relay = { x: Math.floor(anchor.x / 34 * columns), y: Math.floor(anchor.y / 24 * rows) };
    const threat = (x, y) => box
      ? x >= box.left && x <= box.right && y >= box.top && y <= box.bottom &&
        Math.abs(x - boss.x) <= 1.3
      : threatened(kind, x, y, target, phase + cycle);
    boardState = { active, warning, open, relay, threat, box, ringWarning: queuedRing };
    const footprint = Array.from({ length: marker * marker }, (_, index) =>
      [player.x + index % marker, player.y + Math.floor(index / marker)]);
    let struckByRing = false;
    for (const ring of rings) {
      if (footprint.some(([x, y]) => onRing(ring, ring.radius, x, y))) {
        ring.touched = true;
        struckByRing = true;
      }
    }
    const hit = (active || rings.length > 0) && elapsed - lastHurt >= 1.35 &&
      (struckByRing || (active && footprint.some(([x, y]) => threat(x, y))));
    if (hit) {
      lastHurt = elapsed;
      health--;
      updateStatus();
      if (!health) {
        waiting = true;
        lose();
      }
    }
    draw(boardState, elapsed);
    if (!waiting && !signal.aborted) frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
}
