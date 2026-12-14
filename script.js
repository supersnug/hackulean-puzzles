const COMPLETION_STORE_KEY = "hackulean_puzzle_completion_map";
const COMPLETION_SIGNAL = "puzzle_completed";
let corruptionStageTimer = 0;

function readCompletionMap() {
  const raw = localStorage.getItem(COMPLETION_STORE_KEY);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch (_error) {
    // Ignore malformed storage and recover with an empty map.
  }

  return {};
}

function writeCompletionMap(map) {
  localStorage.setItem(COMPLETION_STORE_KEY, JSON.stringify(map));
}

function applyCompletionStatus(map) {
  const cards = document.querySelectorAll(".puzzle-card[data-puzzle-id]");

  cards.forEach((card) => {
    const puzzleId = card.dataset.puzzleId;
    const recovery = window.HackuleanRecoveryState;
    const recovered = (puzzleId === "01-hackpretend" && recovery.isPuzzleOneRecovered()) ||
      (puzzleId === "09-knowledge-test" && window.HackuleanHubAttack.isComplete()) ||
      (puzzleId === "02-destroydatabase" && recovery.isPuzzleTwoRecovered()) ||
      (puzzleId === "03-restorefiles" && recovery.isPuzzleThreeRecovered()) ||
      (puzzleId === "05-fixcorruption" && recovery.isPuzzleFiveRecovered()) ||
      (puzzleId === "06-manage-database" && recovery.isPuzzleSixRecovered()) ||
      (puzzleId === "07-defeat-hackers" && recovery.isPuzzleSevenRecovered());
    if (!puzzleId || (!map[puzzleId] && !recovered)) return;

    const state = card.querySelector(".puzzle-state");
    if (!state) return;

    state.textContent = recovered ? "RECOVERED" : "PUZZLE COMPLETE";
    state.classList.add("puzzle-state-complete");
    if (map[puzzleId]) card.classList.add("puzzle-card-complete");
  });
}

function applyPrerequisiteLocks(map) {
  const gatedCards = document.querySelectorAll(".puzzle-card[data-requires]");

  gatedCards.forEach((card) => {
    const requirements = card.dataset.requires
      .split(",")
      .map((requirement) => requirement.trim())
      .filter(Boolean);
    const requirementsMet = requirements.every((requirement) => Boolean(map[requirement]));
    const state = card.querySelector(".puzzle-state");
    const title = card.querySelector(".puzzle-title");
    const description = card.querySelector(".puzzle-description");

    if (!requirementsMet) {
      card.classList.add("puzzle-card-locked");
      card.setAttribute("aria-disabled", "true");
      if (card.matches("a")) card.setAttribute("tabindex", "-1");
      if (title && card.dataset.lockedTitle) title.textContent = card.dataset.lockedTitle;
      if (description && card.dataset.lockedDescription) {
        description.textContent = card.dataset.lockedDescription;
      } else if (requirements.length === 1 && requirements[0] === "04-metapuzzle-1" && description) {
        const puzzleNumber = card.querySelector(".icon-core")?.textContent.trim();
        if (puzzleNumber) description.textContent = `Complete Metapuzzle 1 to unlock Puzzle ${puzzleNumber}.`;
      }
      return;
    }

    if (card.dataset.comingSoon === "true") {
      if (state && !card.classList.contains("puzzle-card-complete")) state.textContent = "COMING SOON";
      if (description) description.textContent = "Prerequisite complete. This puzzle has not been deployed yet.";
      return;
    }

    card.classList.remove("puzzle-card-locked");
    card.classList.add("puzzle-card-active");
    card.removeAttribute("aria-disabled");
    card.removeAttribute("tabindex");
    if (title && card.dataset.unlockedTitle) title.textContent = card.dataset.unlockedTitle;
    if (state && !state.classList.contains("puzzle-state-complete")) state.textContent = "ENTER";
    if (description) {
      description.textContent = card.dataset.unlockedDescription
        || "The first three missions hide a larger secret. Cross the checkpoint to begin Metapuzzle 1.";
    }
  });
}

function applyPuzzleCounts() {
  const cards = Array.from(document.querySelectorAll(".puzzle-card[data-puzzle-id]"));
  const online = cards.filter((card) => card.matches("a") && !card.classList.contains("puzzle-card-locked")).length;
  document.getElementById("online-count").textContent = `${String(online).padStart(2, "0")} ONLINE`;
  document.getElementById("locked-count").textContent = `${String(cards.length - online).padStart(2, "0")} LOCKED`;
}

function applyCurrentStage(map) {
  window.clearInterval(corruptionStageTimer);
  const widget = document.querySelector(".stage-widget");
  const icon = document.getElementById("stage-widget-icon");
  const stage = document.getElementById("current-stage");
  const status = document.getElementById("stage-widget-status");
  const isStageTwo = Boolean(map["04-metapuzzle-1"]);
  const isStageThree = Boolean(map["08-metapuzzle-2"]);
  let isMetapuzzleActive = false;

  document.body.classList.toggle("stage-two-active", isStageTwo);
  document.body.classList.toggle("stage-three-active", isStageThree);
  if (!window.HackuleanKnowledge.isCorrupted()) {
    document.body.classList.remove("network-corrupted");
    widget.classList.remove("stage-corrupted", "stage-unstable");
  }

  if (window.HackuleanKnowledge.isCorrupted()) {
    document.body.classList.add("network-corrupted");
    widget.classList.add("stage-unstable", "stage-corrupted");
    status.textContent = "NETWORK CORRUPTED";
    const symbols = ["$", "&", "(", "!", "?", "%", "#", "@", "}", "*"];
    const corruptStage = () => {
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      icon.textContent = symbol;
      stage.textContent = `STAGE ${symbol}`;
    };
    corruptStage();
    corruptionStageTimer = window.setInterval(corruptStage, 100);
    window.addEventListener("pagehide", () => window.clearInterval(corruptionStageTimer), { once: true });
    return;
  }

  try {
    isMetapuzzleActive =
      localStorage.getItem("hackulean_metapuzzle_1_active") === "1"
      || localStorage.getItem("hackulean_metapuzzle_2_active") === "1";
  } catch (_error) {
    // Fall back to the resolved stage when storage is unavailable.
  }

  if (isMetapuzzleActive) {
    icon.textContent = "?";
    status.textContent = "SIGNAL UNSTABLE";
    widget.classList.add("stage-unstable");

    const glitchStageNumber = () => {
      stage.textContent = `STAGE ${Math.floor(Math.random() * 9) + 1}`;
    };
    glitchStageNumber();
    const glitchTimer = window.setInterval(glitchStageNumber, 200);
    window.addEventListener("pagehide", () => window.clearInterval(glitchTimer), { once: true });
    return;
  }

  icon.textContent = isStageThree ? "3" : isStageTwo ? "2" : "1";
  stage.textContent = isStageThree ? "STAGE 3" : isStageTwo ? "STAGE 2" : "STAGE 1";
  status.textContent = isStageThree ? "MERGED NETWORK" : isStageTwo ? "NETWORK EXPANDED" : "INITIAL NETWORK";
  widget.classList.toggle("stage-two", isStageTwo && !isStageThree);
  widget.classList.toggle("stage-three", isStageThree);
}

function preventLockedNavigation(event) {
  const metapuzzle = event.target.closest("a[data-puzzle-id='04-metapuzzle-1'], a[data-puzzle-id='08-metapuzzle-2']");
  if (metapuzzle && window.HackuleanKnowledge.isCorrupted()) {
    event.preventDefault();
    showCorruptionError();
    return;
  }
  const lockedCard = event.target.closest("a.puzzle-card[aria-disabled='true']");
  if (lockedCard) event.preventDefault();
}

function processCompletionSignal() {
  const params = new URLSearchParams(window.location.search);
  const pendingPuzzle = window.HackuleanRootOnboarding.pendingPuzzle();
  const puzzleId = params.get("signal") === COMPLETION_SIGNAL ? params.get("puzzle") : pendingPuzzle;
  if (!puzzleId) return "";

  const completionMap = readCompletionMap();
  completionMap[puzzleId] = true;
  writeCompletionMap(completionMap);

  params.delete("signal");
  params.delete("puzzle");
  const query = params.toString();
  const cleanUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history.replaceState({}, "", cleanUrl);
  return puzzleId;
}

function showStageTwoReveal() {
  const reveal = document.getElementById("stage-two-reveal");
  const continueButton = document.getElementById("stage-two-continue");
  reveal.hidden = false;
  document.body.classList.add("stage-two-boot");

  continueButton.addEventListener("click", () => {
    document.body.classList.add("stage-two-closing");
    window.setTimeout(() => {
      reveal.hidden = true;
      document.body.classList.remove("stage-two-boot", "stage-two-closing");
      document.body.classList.add("stage-two-arrived");
    }, 500);
  }, { once: true });
}

function showStageThreeReveal() {
  const reveal = document.getElementById("stage-three-reveal");
  const continueButton = document.getElementById("stage-three-continue");
  reveal.hidden = false;
  document.body.classList.add("stage-three-boot");
  continueButton.addEventListener("click", () => {
    document.body.classList.add("stage-three-closing");
    window.setTimeout(() => {
      reveal.hidden = true;
      document.body.classList.remove("stage-three-boot", "stage-three-closing");
      document.body.classList.add("stage-three-arrived");
    }, 550);
  }, { once: true });
}

function initializeAmbientStageGrid(isStageThree = false) {
  const grid = document.getElementById("ambient-stage-grid");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const cellSize = 23;
  let cells = [];
  let patternTimer = 0;
  let resizeTimer = 0;

  const buildGrid = () => {
    const columns = Math.ceil(window.innerWidth / cellSize) + 1;
    const rows = Math.ceil(window.innerHeight / cellSize) + 1;
    grid.style.setProperty("--ambient-columns", columns);
    grid.style.setProperty("--ambient-rows", rows);

    const fragment = document.createDocumentFragment();
    for (let index = 0; index < columns * rows; index += 1) {
      const cell = document.createElement("span");
      cell.className = "ambient-stage-cell";
      fragment.appendChild(cell);
    }
    grid.replaceChildren(fragment);
    cells = Array.from(grid.children);
  };

  const lightCells = () => {
    patternTimer = window.setTimeout(lightCells, (isStageThree ? 260 : 650) + Math.random() * (isStageThree ? 420 : 850));
    if (!cells.length || document.body.classList.contains("hub-attack-grid-only")) return;
    const count = Math.min(cells.length, (isStageThree ? 30 : 12) + Math.floor(Math.random() * (isStageThree ? 35 : 17)));
    const indexes = new Set();
    while (indexes.size < count) indexes.add(Math.floor(Math.random() * cells.length));

    indexes.forEach((index) => {
      const cell = cells[index];
      cell.classList.remove("active");
      cell.style.setProperty("--cell-duration", `${isStageThree ? 650 : 1100 + Math.random() * (isStageThree ? 650 : 1200)}ms`);
      void cell.offsetWidth;
      cell.classList.add("active");
    });
  };

  buildGrid();
  lightCells();
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(buildGrid, 120);
  });
  window.addEventListener("pagehide", () => {
    window.clearTimeout(patternTimer);
    window.clearTimeout(resizeTimer);
  }, { once: true });
}

function showCorruptionError() {
  window.HackuleanCorruptionUI.popup({
    title: "Metapuzzle unavailable",
    message: "Network corruption has severed this checkpoint. Metapuzzle routing is unavailable.",
    modal: true,
  });
}

const secretRootPhase = window.HackuleanRecoveryState.secretRootPhase();
const independentRoot = secretRootPhase === "independent-banner" || secretRootPhase === "independent";
if (independentRoot) window.HackuleanRecoveryState.finishPuzzleTwo();
if (secretRootPhase && !independentRoot) {
  if (secretRootPhase === "hub") {
    const completionMap = readCompletionMap();
    applyCompletionStatus(completionMap);
    applyPrerequisiteLocks(completionMap);
  }
  window.HackuleanSecretRoot.show(secretRootPhase);
} else if (window.HackuleanKnowledge.read().phase === "recovery") {
  window.HackuleanCorruptionUI.showRecovery();
} else if (["stopping", "hub-collapse"].includes(window.HackuleanKnowledge.read().phase)) {
  window.HackuleanCorruptionUI.startHubCollapse();
} else {
if (window.HackuleanKnowledge.read().phase === "stranded") window.HackuleanKnowledge.save("spread");
const isOverrun = window.HackuleanKnowledge.read().phase === "overrun";
const completedPuzzleId = isOverrun ? "" : processCompletionSignal();
const completionMap = readCompletionMap();
applyCompletionStatus(completionMap);
applyPrerequisiteLocks(completionMap);
applyPuzzleCounts();
applyCurrentStage(completionMap);
if (!isOverrun && completionMap["04-metapuzzle-1"]) initializeAmbientStageGrid(Boolean(completionMap["08-metapuzzle-2"]));
if (completedPuzzleId === "04-metapuzzle-1") showStageTwoReveal();
if (completedPuzzleId === "08-metapuzzle-2") showStageThreeReveal();
document.addEventListener("click", preventLockedNavigation);

if (window.HackuleanKnowledge.isCorrupted()) {
  document.querySelectorAll(".puzzle-card .puzzle-state").forEach((label) => { label.textContent = "CORRUPTED"; });
  if (!isOverrun && new URLSearchParams(location.search).get("signal") === "corruption-blocked") {
    showCorruptionError();
    window.history.replaceState({}, "", window.location.pathname);
  }
}
window.addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); });

const puzzleCards = document.querySelectorAll(".puzzle-card");

puzzleCards.forEach((card, index) => {
  window.setTimeout(() => {
    card.classList.add("revealed");
    if (!independentRoot && !window.HackuleanRecoveryState.isPuzzleOneRecovered() &&
        card.dataset.puzzleId === window.HackuleanRecoveryState.hubCluePuzzle() && completionMap["09-knowledge-test"]) {
      const observer = new IntersectionObserver((entries) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        window.HackuleanSpiderFinale.glitchPuzzleCard(card);
      }, { threshold: .5 });
      observer.observe(card);
      window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
    }
  }, 70 * index);
});

document.addEventListener("hackulean:hub-restored", () => {
  const restoredMap = readCompletionMap();
  document.querySelectorAll(".sf-restored").forEach(card => card.classList.remove("sf-restored"));
  applyCompletionStatus(restoredMap);
  applyPrerequisiteLocks(restoredMap);
  applyPuzzleCounts();
  applyCurrentStage(restoredMap);
  document.querySelector(".shell").inert = false;
  initializeAmbientStageGrid(Boolean(restoredMap["08-metapuzzle-2"]));
}, { once: true });

document.addEventListener("hackulean:spider-fight-cleared", () => {
  const restoredMap = readCompletionMap();
  applyCompletionStatus(restoredMap);
  applyPrerequisiteLocks(restoredMap);
  applyPuzzleCounts();
  applyCurrentStage(restoredMap);
  window.HackuleanSecretReplay.show(document.querySelector(".shell"));
}, { once: true });

if (independentRoot) window.HackuleanIndependentRoot.enter(secretRootPhase === "independent-banner");
else if (window.HackuleanSpiderFinale.read().stage === "victory") window.HackuleanSpiderFinale.restoreHub();
else if (isOverrun) window.HackuleanCorruptionUI.showOverrunHub();
else window.HackuleanRootOnboarding.revealRoot();

}
