import { button } from "./circuit-controls.js?v=1";
import {
  gateTypes, gateInputs, gateOutputs, runGates, instructions, programTray, registerStart,
  capturedRegisters, probes, bootTasks, blockedTicks,
} from "./circuit-repairs.js?v=2";

const letter = index => String.fromCharCode(65 + index);

function table(headings) {
  const element = document.createElement("table");
  element.className = "circuit-readings";
  const head = element.createTHead().insertRow();
  for (const text of headings) {
    const heading = document.createElement("th");
    heading.scope = "col";
    heading.textContent = text;
    head.append(heading);
  }
  return { element, body: element.createTBody() };
}

function row(body, values) {
  const line = body.insertRow();
  return values.map(value => {
    const cell = line.insertCell();
    cell.textContent = value;
    return cell;
  });
}

function scroller(node) {
  const scroll = document.createElement("div");
  scroll.className = "circuit-readings-scroll";
  scroll.tabIndex = 0;
  scroll.append(node);
  return scroll;
}

export function repairGates({ draft, save, win, work, actions, message }) {
  const gates = draft ?? gateInputs.map(() => "AND");
  const gateNames = ["A", "B", "C", "D", "G1", "G2", "G3", "G4", "G5", "G6", "G7"];
  const controls = document.createElement("div");
  controls.className = "circuit-gate-bank";
  gateInputs.forEach(([first, second], index) => {
    const label = document.createElement("label");
    label.textContent = `G${index + 1} · ${gateNames[first]}, ${gateNames[second]}`;
    const select = document.createElement("select");
    for (const type of Object.keys(gateTypes)) select.add(new Option(type, type));
    select.value = gates[index];
    select.addEventListener("change", () => {
      gates[index] = select.value;
      save(gates);
      draw();
    });
    label.append(select);
    controls.append(label);
  });
  const { element, body } = table(["A B C D", "G4 expected", "G6 expected", "G7 expected", "G4 actual", "G6 actual", "G7 actual"]);
  const entries = Array.from({ length: 16 }, (_, input) => {
    const expected = gateOutputs.map(mask => (mask >> input) & 1);
    const cells = row(body, [input.toString(2).padStart(4, "0").split("").join(" "), ...expected, "", "", ""]);
    return { expected, cells: cells.slice(4) };
  });
  function draw() {
    entries.forEach(({ expected, cells }, input) => {
      const signals = runGates(gates, input);
      [signals[7], signals[9], signals[10]].forEach((bit, index) => {
        cells[index].textContent = bit;
        cells[index].dataset.matches = bit === expected[index];
      });
    });
  }
  work.append(controls, scroller(element));
  actions.append(button("Verify logic", () => {
    if (!body.querySelector('[data-matches="false"]')) win();
    else message("The red cells are outputs that disagree with the captured truth table.");
  }));
  draw();
}

export function reconstructProgram({ draft, save, win, work, actions, message }) {
  const sequence = draft ?? [];
  const tray = document.createElement("div");
  const program = document.createElement("div");
  tray.className = program.className = "circuit-instruction-tray";
  program.setAttribute("aria-label", "Queued instructions");
  const { element, body } = table(["Step", "A", "B", "C", "Captured reading"]);
  const entries = Array.from({ length: programTray.length + 1 }, (_, index) => {
    const target = capturedRegisters[index];
    const note = target?.map((value, register) => value === null ? "" : `${letter(register)}=${value}`).filter(Boolean).join(" · ") ?? "—";
    return row(body, [index, "", "", "", note]).slice(1, 4);
  });
  const tiles = programTray.map(instruction => button(instructions[instruction].label, () => {
    sequence.push(instruction);
    save(sequence);
    draw();
    (tiles.find(tile => !tile.disabled) ?? actions.lastElementChild).focus({ preventScroll: true });
  }));
  tray.append(...tiles);

  function draw() {
    program.replaceChildren();
    tiles.forEach((tile, index) => { tile.disabled = sequence.includes(programTray[index]); });
    sequence.forEach((instruction, index) => program.append(button(`${index + 1}. ${instructions[instruction].label}`, () => {
      sequence.splice(index, 1);
      save(sequence);
      draw();
      tiles[programTray.indexOf(instruction)].focus({ preventScroll: true });
    })));
    if (!sequence.length) program.append("Program queue empty.");
    let values = registerStart;
    entries.forEach((cells, index) => {
      if (index > 0 && index <= sequence.length) values = instructions[sequence[index - 1]].step(values);
      cells.forEach((cell, register) => {
        cell.textContent = index > sequence.length ? "—" : values[register];
        const target = capturedRegisters[index]?.[register];
        cell.dataset.matches = index <= sequence.length && target != null ? values[register] === target : "";
      });
    });
  }
  actions.append(button("Reset queue", () => {
    sequence.length = 0;
    save(sequence);
    draw();
  }), button("Verify program", () => {
    if (sequence.length === programTray.length && !body.querySelector('[data-matches="false"]')) win();
    else message("Use every instruction once and match each captured register reading.");
  }));
  work.append(tray, program, scroller(element));
  draw();
}

export function findShorts({ draft, save, win, work, actions, message }) {
  const suspect = draft ?? [];
  const pads = document.createElement("div");
  pads.className = "circuit-probe-pads";
  let highlighted = -1;
  const joints = Array.from({ length: 15 }, (_, index) => {
    const pad = button(letter(index), () => {
      const found = suspect.indexOf(index);
      if (found >= 0) suspect.splice(found, 1);
      else if (suspect.length < 4) suspect.push(index);
      else {
        message("Only four joints are shorted. Clear a suspect first.");
        return;
      }
      save(suspect);
      draw();
    });
    pad.setAttribute("aria-label", `Solder joint ${letter(index)}`);
    pads.append(pad);
    return pad;
  });
  const { element, body } = table(["Probe", "Joints tested", "Shorts found"]);
  const checks = probes.map(([joints, reading], index) => {
    const cells = row(body, ["", joints.map(letter).join(" · "), reading]);
    const probe = button(String(index + 1).padStart(2, "0"), () => {
      highlighted = highlighted === index ? -1 : index;
      draw();
    });
    cells[0].append(probe);
    return probe;
  });
  function draw() {
    joints.forEach((joint, index) => {
      joint.setAttribute("aria-pressed", suspect.includes(index));
      joint.dataset.highlighted = probes[highlighted]?.[0].includes(index) ?? false;
    });
    checks.forEach((check, index) => check.setAttribute("aria-pressed", highlighted === index));
  }
  work.append(pads, scroller(element));
  actions.append(button("Replace marked joints", () => {
    if (suspect.length !== 4) {
      message("Mark exactly four shorted joints.");
      return;
    }
    if (probes.every(([joints, reading]) => joints.filter(joint => suspect.includes(joint)).length === reading)) win();
    else message("That set does not account for all the probe readings.");
  }));
  draw();
}

export function scheduleBoot({ draft, save, win, work, actions, message }) {
  const starts = draft ?? bootTasks.map(() => null);
  const buses = table(["Bus", ...Array.from({ length: 11 }, (_, tick) => String(tick))]);
  const busCells = Object.fromEntries(Object.keys(blockedTicks).map(bus =>
    [bus, row(buses.body, [bus, ...Array(11).fill("·")]).slice(1)]));
  const tasks = table(["Task", "Bus / length", "After", "Start tick"]);
  bootTasks.forEach(([label, bus, length, earliest, latest, after], index) => {
    const cells = row(tasks.body, [`${letter(index)} · ${label}`, `${bus} · ${length}`, after.map(letter).join(", ") || "—", ""]);
    const select = document.createElement("select");
    select.setAttribute("aria-label", `Start tick for ${label}`);
    select.add(new Option("—", ""));
    for (let tick = earliest; tick <= latest; tick++) select.add(new Option(String(tick), String(tick)));
    select.value = starts[index] ?? "";
    select.addEventListener("change", () => {
      starts[index] = select.value === "" ? null : Number(select.value);
      save(starts);
      draw();
    });
    cells.at(-1).append(select);
  });
  function draw() {
    const failures = [];
    for (const [bus, cells] of Object.entries(busCells)) {
      cells.forEach((cell, tick) => {
        const reserved = blockedTicks[bus].includes(tick);
        const labels = bootTasks.flatMap(([, taskBus, length], index) => {
          const start = starts[index];
          return taskBus === bus && start !== null && tick >= start && tick < start + length ? [letter(index)] : [];
        });
        const overlaps = labels.length + Number(reserved) > 1;
        cell.textContent = [...(reserved ? ["×"] : []), ...labels].join("/") || "·";
        cell.dataset.matches = overlaps ? "false" : labels.length ? "true" : "";
        if (overlaps) failures.push(`${bus} bus overlaps at tick ${tick}.`);
      });
    }
    bootTasks.forEach(([label, , , , , dependencies], index) => {
      if (starts[index] === null) return;
      for (const dependency of dependencies) {
        if (starts[dependency] === null || starts[index] < starts[dependency] + bootTasks[dependency][2]) {
          failures.push(`${label} must wait until ${bootTasks[dependency][0].toLowerCase()} finishes.`);
        }
      }
    });
    return failures;
  }
  work.append(scroller(buses.element), scroller(tasks.element));
  actions.append(button("Run restart schedule", () => {
    const failures = draw();
    if (starts.includes(null)) message("Schedule every task.");
    else if (failures.length) message(failures[0]);
    else win();
  }));
  draw();
}
