import { button } from "./circuit-controls.js?v=1";
import { siliconMask, siliconPads, siliconDies, orientDie, studs, bonds, bondsCross, connectedStuds } from "./circuit-repairs.js?v=2";

export function fitSilicon({ draft, save, win, work, actions, message }) {
  const size = siliconMask[0].length;
  const slots = [...siliconMask.join("")].map(cell => cell !== ".");
  const anchors = Object.fromEntries(Object.entries(siliconPads).map(([die, slot]) => [slot, die]));
  const placed = draft ?? {};
  let selected = siliconDies[0];
  let turns = placed[selected.label]?.turns ?? selected.stock;
  let hovering = -1;
  const layout = document.createElement("div");
  layout.className = "circuit-inlay-layout";
  const board = document.createElement("div");
  board.className = "circuit-inlay";
  const tray = document.createElement("div");
  tray.className = "circuit-die-tray";
  const previews = siliconDies.map(die => {
    const pick = button("", () => {
      selected = die;
      turns = placed[die.label]?.turns ?? die.stock;
      draw();
    });
    pick.setAttribute("aria-label", `Die ${die.label}`);
    tray.append(pick);
    return pick;
  });

  function positions(die, at, orientation) {
    return orientDie(die.cells, orientation).map(([dx, dy]) => {
      const x = at % size + dx;
      const y = Math.floor(at / size) + dy;
      return x >= 0 && x < size && y >= 0 && y < siliconMask.length ? y * size + x : -1;
    });
  }
  function occupied() {
    const filled = new Map();
    for (const die of siliconDies) {
      const entry = placed[die.label];
      if (!entry) continue;
      for (const index of positions(die, entry.at, entry.turns)) filled.set(index, die.label);
    }
    return filled;
  }
  const tiles = slots.map((valid, index) => {
    const cell = button(anchors[index] ?? "", () => {
      const filled = occupied();
      const cells = positions(selected, index, turns);
      if (cells.some(at => !slots[at] || (anchors[at] && anchors[at] !== selected.label) ||
          (filled.has(at) && filled.get(at) !== selected.label))) {
        message("That die does not fit there.");
        return;
      }
      placed[selected.label] = { at: index, turns };
      save(placed);
      message("");
      draw();
    });
    cell.disabled = !valid;
    cell.setAttribute("aria-label", `Row ${1 + Math.floor(index / size)}, column ${1 + index % size}${anchors[index] ? `, pad ${anchors[index]}` : ""}`);
    cell.addEventListener("pointerenter", () => { hovering = index; drawBoard(); });
    board.append(cell);
    return cell;
  });
  board.addEventListener("pointerleave", () => { hovering = -1; drawBoard(); });

  function drawBoard() {
    const filled = occupied();
    const preview = hovering < 0 ? [] : positions(selected, hovering, turns);
    tiles.forEach((tile, index) => {
      tile.dataset.die = filled.get(index) ?? "";
      tile.dataset.preview = preview.includes(index);
    });
  }
  function draw() {
    previews.forEach((pick, index) => {
      const die = siliconDies[index];
      const cells = orientDie(die.cells, die === selected ? turns : (placed[die.label]?.turns ?? die.stock));
      const left = Math.min(...cells.map(([x]) => x));
      const width = Math.max(...cells.map(([x]) => x)) - left + 1;
      const height = Math.max(...cells.map(([, y]) => y)) + 1;
      const preview = document.createElement("span");
      preview.className = "circuit-die-shape";
      preview.style.gridTemplateColumns = `repeat(${width}, 8px)`;
      preview.style.gridTemplateRows = `repeat(${height}, 8px)`;
      cells.forEach(([x, y], cellIndex) => {
        const dot = document.createElement("i");
        dot.style.gridArea = `${y + 1} / ${x - left + 1}`;
        if (cellIndex === 0) dot.className = "circuit-die-pin";
        preview.append(dot);
      });
      pick.dataset.die = die.label;
      pick.dataset.placed = Boolean(placed[die.label]);
      pick.setAttribute("aria-pressed", die === selected);
      pick.replaceChildren(die.label, preview);
    });
    drawBoard();
  }
  layout.append(board, tray);
  work.append(layout);
  actions.append(button("Rotate die", () => { turns = (turns + 1) % 4; draw(); }),
    button("Lift die", () => {
      delete placed[selected.label];
      save(placed);
      draw();
    }), button("Test lattice", () => {
      if (occupied().size === slots.filter(Boolean).length) win();
      else message("The lattice still has gaps.");
    }));
  draw();
}

export function joinBonds({ draft, save, win, work, actions, message }) {
  const wires = draft ?? bonds.map(() => 0);
  const layout = document.createElement("div");
  layout.className = "circuit-bond-field";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  layout.append(svg);
  const xAt = x => 9 + x * 16.4;
  const yAt = y => 14 + y * 24;
  let selected = -1;
  const pins = studs.map(([x, y, target], index) => {
    const pin = button(String(target), () => {
      if (selected < 0 || selected === index) {
        selected = selected === index ? -1 : index;
        draw();
        return;
      }
      const edge = bonds.findIndex(pair => pair.includes(selected) && pair.includes(index));
      if (edge < 0) {
        message("Bond wires can only join the nearest pins in the same row or column.");
        selected = index;
      } else if (wires[edge] === 0 && bonds.some((other, at) => wires[at] > 0 && bondsCross(bonds[edge], other))) {
        message("A bond wire cannot cross another wire.");
        selected = -1;
      } else {
        wires[edge] = (wires[edge] + 1) % 3;
        selected = -1;
        save(wires);
        message("");
      }
      draw();
    });
    pin.style.left = `${xAt(x)}%`;
    pin.style.top = `${yAt(y)}%`;
    layout.append(pin);
    return pin;
  });
  function count(index) {
    return bonds.reduce((total, pair, edge) => total + (pair.includes(index) ? wires[edge] : 0), 0);
  }
  function draw() {
    svg.replaceChildren();
    bonds.forEach(([a, b], index) => {
      const [x1, y1] = studs[a];
      const [x2, y2] = studs[b];
      const shifts = wires[index] === 2 ? [-1.2, 1.2] : [0];
      if (!wires[index]) return;
      for (const shift of shifts) {
        const line = document.createElementNS(svg.namespaceURI, "line");
        const dx = x1 === x2 ? shift : 0;
        const dy = y1 === y2 ? shift : 0;
        line.setAttribute("x1", xAt(x1) + dx);
        line.setAttribute("y1", yAt(y1) + dy);
        line.setAttribute("x2", xAt(x2) + dx);
        line.setAttribute("y2", yAt(y2) + dy);
        svg.append(line);
      }
    });
    pins.forEach((pin, index) => {
      const current = count(index);
      const [, , target] = studs[index];
      pin.dataset.aligned = current === target;
      pin.dataset.over = current > target;
      pin.setAttribute("aria-pressed", index === selected);
      pin.setAttribute("aria-label", `Pin ${index + 1}, ${current} of ${target} wires`);
    });
  }
  work.append(layout);
  actions.append(button("Reset wires", () => {
    wires.fill(0);
    selected = -1;
    save(wires);
    draw();
  }), button("Test continuity", () => {
    if (studs.every(([, , target], index) => count(index) === target) && connectedStuds(wires)) win();
    else message("Every pin needs its numbered wire count, and all pins must belong to one circuit.");
  }));
  draw();
}
