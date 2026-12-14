(() => {
  const mod = (number, range) => (number % range + range) % range;
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const readings = values => values.map((value, index) => `${letters[index]}=${value}`).join("  ");

  function power(title, target, wiring, offsets, note, breach) {
    const effects = wiring.map(coupler => Array.from(coupler, rail => letters.indexOf(rail)));
    const initial = [...target];
    effects.forEach((rails, index) => rails.forEach(rail => { initial[rail] = mod(initial[rail] + offsets[index], 4); }));
    return { type: "power", title, target, initial, effects, note, breach,
      packet: `CALIBRATION / rail loads: ${readings(target)}` };
  }

  function phase(title, target, trim, note, breach, effects = target.map((_, index) =>
    index === target.length - 1 ? [index] : [index, index + 1])) {
    return { type: "phase", title, target, trim, effects, initial: target.map(() => 0), note, breach,
      packet: `REFERENCE / output phase: ${readings(target)}` };
  }

  function phaseReadings(values, trim, effects) {
    const outputs = [...trim];
    effects.forEach((feeds, index) => feeds.forEach(channel => {
      outputs[channel] = mod(outputs[channel] + values[index], 8);
    }));
    return outputs;
  }

  function randomIndex(seed) {
    let state = seed >>> 0;
    return limit => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(state / 2 ** 32 * limit);
    };
  }

  function hasFullRank(effects) {
    // Both moduli are powers of two, so full rank modulo two guarantees a unique solution.
    const rows = effects.map(feeds => feeds.reduce((mask, channel) => mask | (1 << channel), 0));
    for (let column = 0; column < rows.length; column++) {
      const bit = 1 << column;
      const pivot = rows.findIndex((row, index) => index >= column && (row & bit));
      if (pivot < 0) return false;
      [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
      for (let index = column + 1; index < rows.length; index++) {
        if (rows[index] & bit) rows[index] ^= rows[column];
      }
    }
    return true;
  }

  function wireFeedback(size, pick) {
    const ring = Array.from({ length: size }, (_, index) => index);
    for (let index = size - 1; index > 0; index--) {
      const swap = pick(index + 1);
      [ring[index], ring[swap]] = [ring[swap], ring[index]];
    }
    const effects = ring.map((_, index) => [index]);
    ring.forEach((channel, index) => effects[channel].push(ring[(index + 1) % size]));
    const unused = feeds => ring.filter(channel => !feeds.includes(channel));
    // The closed ring makes each channel depend on the others. One extra feed breaks its parity tie.
    const breaker = effects[pick(size)];
    breaker.push(unused(breaker)[pick(size - 2)]);
    for (const feeds of effects) {
      if (pick(3) === 0) continue;
      const choices = unused(feeds);
      feeds.push(choices[pick(choices.length)]);
      if (!hasFullRank(effects)) feeds.pop();
    }
    return effects.map(feeds => feeds.sort((left, right) => left - right));
  }

  function nonzeroSettings(size, limit, pick) {
    const settings = Array.from({ length: size }, () => pick(limit));
    if (settings.every(value => value === 0)) settings[pick(size)] = 1;
    return settings;
  }

  function route(title, size, directions, ports, walls, rough, note, breach) {
    // The calibration trace supplies a known valid path; the player can find any route meeting the same constraints.
    const start = 0;
    const deltas = { E: 1, S: size, W: -1, N: -size };
    const trace = [start];
    for (const step of directions) trace.push(trace.at(-1) + deltas[step]);
    const names = Object.fromEntries(ports);
    const order = trace.filter(cell => names[cell]).map(cell => names[cell]);
    const energy = trace.slice(1).reduce((total, cell) => total + (rough.includes(cell) ? 2 : 1), 0);
    return { type: "route", title, size, start, goal: trace.at(-1), order, energy, names, walls, rough, note, breach,
      packet: `RELAY PROBE / ${order.join(" → ")} / impedance ${energy}` };
  }

  function scans(rows) {
    return rows.map(row => row.join("").match(/#+/g)?.map(group => group.length).join(" ") ?? "0");
  }

  function quarantine(title, rows, note, breach) {
    const cells = rows.map(row => [...row]);
    const rowRuns = scans(cells);
    const columnRuns = scans(cells[0].map((_, column) => cells.map(row => row[column])));
    return { type: "quarantine", title, size: rows.length, rowRuns, columnRuns, rows, note, breach,
      packet: `MEMORY SNAPSHOT / columns: ${columnRuns.map((run, i) => `${i + 1}=[${run}]`).join("  ")}` };
  }

  function turnSnapshot(rows, pick) {
    let image = pick(2) ? rows.map(row => [...row].reverse().join("")) : rows;
    const turns = pick(4);
    for (let turn = 0; turn < turns; turn++) {
      image = image.map((_, column) => image.map(row => row[column]).reverse().join(""));
    }
    return image;
  }

  function arena(title, fight, relays, note, breach) {
    return { type: "arena", title, fight, relays, note, breach,
      packet: fight === 2 ? relays.map((sequence, i) => `CONTAINMENT / pass ${i + 1}: ${sequence.join(" → ")}`) :
        `FIELD RELAYS / ${relays[0].join(" → ")}` };
  }

  const stages = [
    power("Intake junction", [1, 0, 3, 2, 1], ["AC", "AB", "BCD", "DE", "CE"], [1, 2, 1, 3, 2],
      "Five cross-wired rails. Stepping a coupler increments every rail on its plate."),
    phase("Carrier alignment", [4, 0, 6, 3, 7, 1], [2, 3, 5, 1, 6, 7],
      "Every dial feeds its own channel and the downstream channel. The engraved offsets are fixed."),
    route("Return relay", 5, "EESSEESS", [[2, "C"], [12, "A"], [14, "D"]],
      [6, 10, 18, 22], [7, 13, 19], "Closed traces only. Every segment is single-use; high-resistance tiles draw twice as much."),
    power("Auxiliary breakers", [3, 3, 2, 1, 0, 2, 3], ["ABCF", "BE", "CF", "BCDF", "ABE", "BFG", "BDG"], [3, 2, 1, 2, 3, 2, 1],
      "Primary load has returned. The auxiliary bank still carries the last recorded offset."),
    phase("Archive oscillator", [2, 6, 2, 5, 7, 0, 4], [7, 1, 6, 4, 3, 2, 5],
      "Old labels flicker across the glass. The physical dial positions still resolve cleanly.", "stale"),
    route("Outer ring bypass", 6, "EESSEENESSSS", [[2, "G"], [16, "P"], [11, "X"], [29, "Q"], [7, "M"], [25, "T"]],
      [6, 9, 13, 18, 21, 24, 28, 33], [14, 10, 23, 35], "The scanner picks up nearby relays outside the measured return trace.", "foreign"),
    quarantine("Block isolation", ["..#..", ".###.", "#####", "#.#.#", ".###."],
      "The monitor groups consecutive overwritten addresses. Isolating a clean block would spread the fault.", "crawl"),
    power("Emergency shunts", [0, 1, 2, 3, 1, 3, 2, 0, 1], ["AFG", "BFGJ", "BCDJ", "ABD", "BCEG", "ACEF", "FGH", "FHJ", "ACHJ"],
      [1, 1, 3, 2, 1, 2, 1, 3, 3],
      "The spiders have bridged the shunts. One plate marks every rail it can still reach.", "crawl"),
    arena("First breach", 0, [["B", "A", "C"]],
      "The relay floor has opened. Your field unit is already online.", "breach"),
    quarantine("Replicated cache", ["#....#", "##..##", ".####.", "######", "#.##.#", "..##.."],
      "The spiders have spread into a larger cache bank. Its address map is still readable.", "crawl"),
    route("Compromised backbone", 7, "EEESSSWWSEEEESS", [[3, "K"], [24, "R"], [29, "V"], [33, "N"], [40, "F"], [15, "C"], [34, "P"]],
      [7, 11, 16, 20, 21, 25, 28, 35, 39, 45], [10, 17, 23, 31, 40], "The spiders have duplicated traffic across several cells. The trace can't double back through a live segment.", "foreign"),
    arena("Containment floor", 1, [["C", "D", "A", "B"]],
      "The floor relays are intact. The spiders have taken control of the perimeter emitters.", "breach"),
    quarantine("Core memory lattice", ["..#.#..", ".#####.", "##.#.##", "#######", ".#####.", "#..#..#", ".##.##."],
      "The glowing spider is rewriting an address lattice. The local columns no longer agree with the captured image.", "crawl"),
    arena("Core chamber", 2, [["A", "D"], ["C", "B", "A"], ["D", "B", "C"]],
      "The glowing spider waits beyond the last seal.", "core"),
  ];

  function forRun(seed, firstRandomStage) {
    return stages.map((stage, index) => {
      if (index < firstRandomStage) return stage;
      const pick = randomIndex(seed ^ Math.imul(index + 1, 0x9e3779b9));
      if (stage.type === "quarantine" && stage.size > 5) {
        return quarantine(stage.title, turnSnapshot(stage.rows, pick), stage.note, stage.breach);
      }
      if (!["power", "phase"].includes(stage.type)) return stage;
      const size = stage.initial.length;
      const effects = wireFeedback(size, pick);
      if (stage.type === "power") {
        const target = Array.from({ length: size }, () => pick(4));
        const wiring = effects.map(feeds => feeds.map(channel => letters[channel]).join(""));
        return power(stage.title, target, wiring, nonzeroSettings(size, 4, pick), stage.note, stage.breach);
      }
      const trim = Array.from({ length: size }, () => pick(8));
      const target = phaseReadings(nonzeroSettings(size, 8, pick), trim, effects);
      return phase(stage.title, target, trim,
        "Each dial feeds the listed channels, including its own. The reference output is on the root terminal.",
        stage.breach, effects);
    });
  }

  window.HackuleanRecoveryBoards = Object.freeze({ forRun, mod, letters, scans, phaseReadings });
})();
