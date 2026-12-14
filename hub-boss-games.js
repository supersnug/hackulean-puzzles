function button(parent, label, action) {
  const node = document.createElement("button");
  node.type = "button";
  node.textContent = label;
  node.addEventListener("click", action);
  parent.append(node);
  return node;
}

const bands = [[1, 5, 1], [2, 3, 6], [3, 2, 3], [5, 1, 5]];
const wave = (values, t) => bands.reduce((sum, [frequency], index) => {
  const [strength, phase] = values[index];
  return sum + strength * Math.sin(t * frequency + phase * Math.PI / 4);
}, 0);

export function spectrum({ work, controls, draft, save, message, win }) {
  const target = bands.map(([, strength, phase]) => [strength, phase]);
  const values = draft ?? bands.map(() => [0, 0]);
  const plot = document.createElement("canvas");
  plot.className = "hub-boss-spectrum";
  plot.width = 640;
  plot.height = 128;
  plot.setAttribute("aria-label", "Compare the white reference wave with your cyan signal.");
  const ctx = plot.getContext("2d");
  const rack = document.createElement("div");
  rack.className = "hub-boss-rack";
  const hints = document.createElement("p");
  hints.textContent = "The analyzer reads strengths 5, 3, 2, 1 in descending order. The lower the frequency, the stronger the signal.";

  function draw() {
    ctx.fillStyle = "#120a17";
    ctx.fillRect(0, 0, 640, 128);
    for (const [data, color] of [[target, "#fbedf1"], [values, "#46e0d3"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < 640; x++) ctx.lineTo(x, 64 - wave(data, x / 639 * Math.PI * 2) * 4);
      ctx.stroke();
    }
  }
  bands.forEach(([frequency], index) => {
    const panel = document.createElement("fieldset");
    const title = document.createElement("legend");
    title.textContent = `${frequency}× harmonic`;
    panel.append(title);
    for (const [field, label, max] of [[0, "Strength", 5], [1, "Phase", 7]]) {
      const wrapper = document.createElement("label");
      wrapper.textContent = label;
      const select = document.createElement("select");
      for (let value = 0; value <= max; value++) select.add(new Option(String(value), String(value)));
      select.value = values[index][field];
      select.addEventListener("change", () => {
        values[index][field] = Number(select.value);
        save(values);
        draw();
      });
      wrapper.append(select);
      panel.append(wrapper);
    }
    rack.append(panel);
  });
  work.append(plot, rack, hints);
  button(controls, "Measure harmonics", () => {
    const report = target.map(([strength, phase], index) => {
      const reading = values[index];
      return reading[0] !== strength ? "strength off" : reading[1] !== phase ? "phase off" : "locked";
    });
    if (report.every(value => value === "locked")) win();
    else message(report.map((value, index) => `${bands[index][0]}×: ${value}`).join(" · "));
  });
  draw();
}

const opticsSize = 7;
const mirrors = [[0, 0], [0, 2], [1, 0], [2, 1], [2, 4], [2, 5], [2, 6], [4, 1], [5, 6]];
const beams = [
  { from: [-1, 1, 1, 0], to: [-1, 4], color: "#ff7e98" },
  { from: [4, -1, 0, 1], to: [2, -1], color: "#9df8ff" },
  { from: [7, 5, -1, 0], to: [5, -1], color: "#eec776" },
  { from: [1, 7, 0, -1], to: [-1, 2], color: "#bba5ff" },
];

function trace(from, layouts) {
  let [x, y, dx, dy] = from;
  const path = [[x, y]];
  const seen = new Set();
  for (;;) {
    x += dx;
    y += dy;
    path.push([x, y]);
    if (x < 0 || x >= opticsSize || y < 0 || y >= opticsSize) return path;
    const state = `${x},${y},${dx},${dy}`;
    if (seen.has(state)) return path;
    seen.add(state);
    const mirror = mirrors.findIndex(([mx, my]) => mx === x && my === y);
    if (mirror >= 0) [dx, dy] = layouts[mirror] ? [dy, dx] : [-dy, -dx];
  }
}

export function optics({ work, controls, draft, save, message, win }) {
  const layouts = draft ?? mirrors.map(() => false);
  const board = document.createElement("div");
  board.className = "hub-boss-optics";
  const plot = document.createElement("canvas");
  plot.width = plot.height = 360;
  plot.setAttribute("aria-hidden", "true");
  const ctx = plot.getContext("2d");
  board.append(plot);
  const switches = mirrors.map(([x, y], index) => {
    const node = button(board, "", () => {
      layouts[index] = !layouts[index];
      save(layouts);
      draw();
    });
    node.style.left = `${(x + 1.5) / 9 * 100}%`;
    node.style.top = `${(y + 1.5) / 9 * 100}%`;
    return node;
  });
  function draw() {
    ctx.fillStyle = "#171022";
    ctx.fillRect(0, 0, 360, 360);
    ctx.strokeStyle = "#4c354e";
    for (let i = 1; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 40, 40);
      ctx.lineTo(i * 40, 320);
      ctx.moveTo(40, i * 40);
      ctx.lineTo(320, i * 40);
      ctx.stroke();
    }
    beams.forEach(({ from, to, color }, index) => {
      ctx.strokeStyle = ctx.fillStyle = color;
      const path = trace(from, layouts);
      ctx.beginPath();
      ctx.lineWidth = 2;
      path.forEach(([x, y]) => ctx.lineTo((x + 1.5) * 40, (y + 1.5) * 40));
      ctx.stroke();
      [from, to].forEach(([x, y], endpoint) => {
        ctx.font = "bold 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${index + 1}${endpoint ? "◆" : "▶"}`, (x + 1.5) * 40, (y + 1.5) * 40 + 5);
      });
    });
    switches.forEach((node, index) => {
      const [x, y] = mirrors[index];
      node.textContent = layouts[index] ? "\\" : "/";
      node.setAttribute("aria-label", `Mirror row ${y + 1}, column ${x + 1}, ${layouts[index] ? "backslash" : "slash"}`);
    });
  }
  work.append(board);
  button(controls, "Lock beam exits", () => {
    const correct = beams.filter(({ from, to }) =>
      trace(from, layouts).at(-1).every((value, index) => value === to[index])).length;
    if (correct === beams.length) win();
    else message(`${correct} of ${beams.length} beams reach their matching exit.`);
  });
  draw();
}

const salvage = [
  "########",
  "#.  $. #",
  "# $#  ##",
  "# $@## #",
  "#   #  #",
  "#      #",
  "########",
].join("");
const width = 8;
const docks = [...salvage].flatMap((tile, index) => tile === "." || tile === "@" ? [index] : []);
const initial = {
  player: salvage.indexOf("@"),
  crates: [...salvage].flatMap((tile, index) => tile === "$" ? [index] : []),
};

export function recoverCrates({ work, controls, draft, save, message, win, signal }) {
  let state = draft ?? initial;
  const history = [];
  const board = document.createElement("div");
  board.className = "hub-boss-salvage";
  board.tabIndex = 0;
  board.setAttribute("aria-label", "Crate board. Use arrows to push crates to the docks.");
  const tiles = [...salvage].map(() => {
    const tile = document.createElement("span");
    board.append(tile);
    return tile;
  });
  function draw() {
    tiles.forEach((tile, index) => {
      tile.dataset.wall = salvage[index] === "#";
      tile.dataset.dock = docks.includes(index);
      tile.textContent = index === state.player ? "⬡" : state.crates.includes(index) ? "◆" : docks.includes(index) ? "·" : "";
    });
  }
  function move(offset) {
    const adjacent = state.player + offset;
    if (salvage[adjacent] === "#") return;
    const pushing = state.crates.includes(adjacent);
    const ahead = adjacent + offset;
    if (pushing && (salvage[ahead] === "#" || state.crates.includes(ahead))) return;
    history.push(state);
    state = {
      player: adjacent,
      crates: pushing ? state.crates.map(crate => crate === adjacent ? ahead : crate) : state.crates,
    };
    save(state);
    draw();
    if (state.crates.every(crate => docks.includes(crate))) win();
  }
  const directions = [[-width, "↑"], [-1, "←"], [width, "↓"], [1, "→"]];
  board.addEventListener("keydown", event => {
    const offset = { ArrowUp: -width, ArrowLeft: -1, ArrowDown: width, ArrowRight: 1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    move(offset);
  }, { signal });
  work.append(board);
  for (const [offset, label] of directions) button(controls, label, () => move(offset));
  button(controls, "Undo", () => {
    if (!history.length) return;
    state = history.pop();
    save(state);
    draw();
  });
  button(controls, "Reset crates", () => {
    state = initial;
    history.length = 0;
    save(state);
    draw();
    message("Crates returned to their starting positions.");
  });
  draw();
  board.focus();
}
