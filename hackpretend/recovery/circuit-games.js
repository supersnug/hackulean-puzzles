import { fitSilicon, joinBonds } from "./circuit-spatial.js?v=1";
import { findShorts, reconstructProgram, repairGates, scheduleBoot } from "./circuit-diagnostics.js?v=1";

const games = [
  [scheduleBoot, "Assign a start tick to each boot task. Tasks sharing a bus cannot overlap each other or a reserved tick. Every prerequisite must finish before its dependent task starts."],
  [findShorts, "Find the four shorted joints. Each probe reports how many of the joints it tested are shorted. Select a probe number to highlight those joints."],
  [joinBonds, "Select two neighboring pins to add a wire. Repeat for a double wire, or again to clear it. Match every pin’s number and connect the whole board without crossings."],
  [reconstructProgram, "Rebuild the lost program using each instruction once. The captured readings show the register values after specific steps. Registers wrap from 15 to 0. XOR sets a bit when exactly one input has it."],
  [repairGates, "Choose a gate for each junction so the three outputs match the captured truth table for all 16 inputs."],
  [fitSilicon, "Fill the entire lattice with the six dies. Rotate a die, then click the cell for its bright alignment pin. The lettered pads must be covered by their matching dies."],
];

export function mountCircuitGame(stage, layer, title, state, saveState, complete) {
  const [play, instructions] = games[layer];
  const panel = document.createElement("section");
  panel.className = "circuit-game";
  panel.innerHTML = `<header><p>RESTART CIRCUIT · LAYER ${games.length - layer} OF ${games.length}</p><h1 tabindex="-1"></h1></header>
    <p class="circuit-instructions"></p><div class="circuit-work"></div>
    <p class="circuit-feedback" role="status"></p><div class="circuit-actions"></div>`;
  const heading = panel.querySelector("h1");
  const feedback = panel.querySelector(".circuit-feedback");
  heading.textContent = title;
  panel.querySelector(".circuit-instructions").textContent = instructions;
  stage.append(panel);
  play({
    draft: state.draft,
    work: panel.querySelector(".circuit-work"),
    actions: panel.querySelector(".circuit-actions"),
    message: text => { feedback.textContent = text; },
    save: draft => {
      state.draft = draft;
      saveState(state);
    },
    win() {
      panel.remove();
      complete();
    },
  });
  heading.focus({ preventScroll: true });
}
