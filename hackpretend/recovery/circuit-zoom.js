import { circuitLayers } from "./circuit-depth.js?v=2";
import { mountCircuitGame } from "./circuit-games.js?v=3";
import { showRestartComplete } from "./circuit-finish.js?v=2";

const runKey = "hackulean_puzzle01_circuit_run";
const previousZoomKey = "hackulean_puzzle01_restart_zoom";
const layerDuration = 10000;
const magnification = 8;
const repairVersion = 2;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => clamp(value) ** 2 * (3 - 2 * clamp(value));

function insetLayer(index, camera, width, height) {
  const { focusX = .5, focusY = .5 } = circuitLayers[index];
  return {
    x: camera.x + (focusX - .5) * width * camera.sx,
    y: camera.y + (focusY - .5) * height * camera.sy,
    sx: camera.sx / magnification,
    sy: camera.sy / magnification,
  };
}

function readRun() {
  try {
    const saved = JSON.parse(localStorage.getItem(runKey));
    if (!Number.isInteger(saved?.layer) || saved.layer < 0 || saved.layer > circuitLayers.length) return null;
    if (!Array.isArray(saved.repaired)) {
      saved.repaired = Array.from({ length: saved.layer }, (_, index) => index);
      selectLayer(saved);
    }
    if (saved.repairVersion !== repairVersion) {
      saved.repairVersion = repairVersion;
      saved.draft = null;
      delete saved.round;
      delete saved.queued;
    }
    return saved;
  } catch (_) {}
  return null;
}

function selectLayer(state) {
  const next = circuitLayers.findLastIndex((_, index) => !state.repaired.includes(index));
  state.layer = next < 0 ? circuitLayers.length : next;
  state.draft = null;
}

function saveRun(state) {
  try { localStorage.setItem(runKey, JSON.stringify(state)); } catch (_) {}
}

export function hasCircuitProgress() {
  try { return !!readRun() || localStorage.getItem(previousZoomKey) === "complete"; } catch (_) { return false; }
}

export function showCircuitZoom(board, { resume = false } = {}) {
  const state = readRun() ?? { layer: circuitLayers.length - 1, repaired: [], draft: null, handoff: false, repairVersion };
  function finish() {
    state.handoff = true;
    saveRun(state);
    void showRestartComplete(() => {
      state.handoff = false;
      saveRun(state);
    });
  }
  if (state.layer === circuitLayers.length) {
    finish();
    return;
  }

  const source = board.getBoundingClientRect();
  const stage = document.createElement("section");
  stage.className = "circuit-zoom";
  stage.setAttribute("aria-label", "Circuit board");
  stage.tabIndex = -1;
  const views = circuitLayers.map(layer => {
    const view = document.createElement("div");
    view.className = "circuit-zoom-layer";
    view.innerHTML = layer.art ?? '<img src="restart-board.svg?v=1" alt="" />';
    view.hidden = true;
    stage.append(view);
    return view;
  });
  document.querySelector("main").inert = true;
  document.body.append(stage);
  document.documentElement.classList.add("circuit-zoom-active");
  stage.focus({ preventScroll: true });

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function draw(elapsed) {
    const depth = elapsed / layerDuration;
    const width = innerWidth;
    const height = innerHeight;
    const current = Math.max(0, Math.floor(depth) - 1);
    const zoom = depth < 1 ? 0 : depth - 1 - current;
    let camera;
    if (reducedMotion) {
      views.forEach((view, index) => { view.hidden = index !== current; });
      return;
    }

    if (depth < 1) {
      const remaining = 1 - smooth(depth);
      camera = {
        x: (source.left + source.width / 2 - width / 2) * remaining,
        y: (source.top + source.height / 2 - height / 2) * remaining,
        sx: (source.width / width) ** (1 - depth),
        sy: (source.height / height) ** (1 - depth),
      };
    } else {
      const size = magnification ** zoom;
      const focus = insetLayer(current, { x: 0, y: 0, sx: size, sy: size }, width, height);
      const shift = smooth(zoom);
      camera = { x: -focus.x * shift, y: -focus.y * shift, sx: size, sy: size };
    }

    views.forEach((view, index) => {
      const visible = index >= current && Math.min(camera.sx * width, camera.sy * height) >= 1;
      if (view.hidden === visible) view.hidden = !visible;
      if (visible) {
        view.style.transform = `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.sx}, ${camera.sy})`;
      }
      if (index >= current) camera = insetLayer(index, camera, width, height);
    });
  }

  const layerDepth = index => (index + 1) * layerDuration;
  function inspectLayer() {
    draw(layerDepth(state.layer));
    saveRun(state);
    mountCircuitGame(stage, state.layer, circuitLayers[state.layer].name, state, saveRun, () => {
      const start = layerDepth(state.layer);
      state.repaired.push(state.layer);
      selectLayer(state);
      saveRun(state);
      const complete = state.layer === circuitLayers.length;
      zoomBetween(start, complete ? 0 : layerDepth(state.layer), complete ? () => {
        stage.remove();
        finish();
      } : inspectLayer);
    });
  }

  function zoomBetween(from, to, arrived) {
    let elapsed = 0;
    let previous;
    const duration = Math.abs(to - from);
    function resetClock() { previous = undefined; }
    function advance(now) {
      if (previous !== undefined && !document.hidden) elapsed += now - previous;
      previous = now;
      if (elapsed >= duration) {
        document.removeEventListener("visibilitychange", resetClock);
        arrived();
      } else {
        draw(from + (to - from) * elapsed / duration);
        requestAnimationFrame(advance);
      }
    }
    if (reducedMotion) {
      arrived();
      return;
    }
    document.addEventListener("visibilitychange", resetClock);
    draw(from);
    requestAnimationFrame(advance);
  }

  if (resume) inspectLayer();
  else zoomBetween(0, layerDepth(state.layer), inspectLayer);
}
