(() => {
  const rows = Object.freeze([
    "###############",
    "#S....#.......#",
    "#..M..D..C....#",
    "#.....#N...P..#",
    "#########Q#####",
    "#########G#####",
    "#.....#.......#",
    "#..O..R...W...#",
    "#..W..#.......#",
    "###T###########",
    "#.....X......F#",
    "#.....#.......#",
    "###############",
  ]);
  const circuits = window.HackuleanWardenCircuits;
  const cell = (x, y) => rows[y]?.[x] || "#";
  const initial = () => ({ player: { x: 1, y: 1 }, crate: { x: 9, y: 2 }, power: "blue", watchdog: false, route: false, archive: false, defeated: false, circuits: { M: false, N: false, O: false }, wiring: Object.fromEntries(Object.entries(circuits.boards).map(([id, board]) => [id, [...board.initial]])) });
  function restore(saved) {
    const state = initial();
    for (const key of ["watchdog", "route", "archive", "defeated"]) state[key] = saved?.[key] === true;
    for (const [id, flag] of [["M", "watchdog"], ["N", "route"], ["O", "archive"]]) {
      state.circuits[id] = saved?.circuits?.[id] === true || state[flag] || state.defeated;
      const turns = saved?.wiring?.[id];
      if (Array.isArray(turns) && turns.length === state.wiring[id].length && turns.every(value => Number.isInteger(value) && value >= 0 && value < 4)) state.wiring[id] = [...turns];
      else if (state.circuits[id]) state.wiring[id] = circuits.boards[id].ports.map(() => 0);
    }
    for (const key of ["player", "crate"]) {
      const point = saved?.[key];
      if (point && Number.isInteger(point.x) && Number.isInteger(point.y) && cell(point.x, point.y) !== "#") state[key] = { x: point.x, y: point.y };
    }
    if (state.player.x === state.crate.x && state.player.y === state.crate.y) state.player = initial().player;
    if (saved?.power === "red") state.power = "red";
    return state;
  }
  function open(tile, state) {
    if (tile === "D") return state.watchdog;
    if (tile === "G") return state.route;
    if (tile === "Q") return cell(state.crate.x, state.crate.y) === "P";
    if (tile === "R") return state.power === "red";
    if (tile === "T") return state.power === "blue";
    if (tile === "X") return state.archive;
    return tile !== "#";
  }
  function near(state, symbol) {
    return rows.some((row, y) => [...row].some((tile, x) => tile === symbol && Math.abs(x - state.player.x) + Math.abs(y - state.player.y) <= 1));
  }
  function move(state, direction) {
    const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[direction];
    if (!delta || state.defeated) return state;
    const player = { x: state.player.x + delta[0], y: state.player.y + delta[1] };
    if (!open(cell(player.x, player.y), state)) return state;
    let crate = state.crate;
    if (player.x === crate.x && player.y === crate.y) {
      crate = { x: crate.x + delta[0], y: crate.y + delta[1] };
      if (!open(cell(crate.x, crate.y), state)) return state;
    }
    return { ...state, player, crate };
  }
  function rotate(state, station, index) {
    if (state.defeated || !circuits.boards[station]?.ports[index] || state.circuits[station]) return state;
    const turns = [...state.wiring[station]]; turns[index] = (turns[index] + 1) % 4;
    return { ...state, wiring: { ...state.wiring, [station]: turns } };
  }
  function energize(state, station) {
    if (state.defeated || !circuits.boards[station]) return { state, message: "No active circuit selected." };
    if (!near(state, station)) return { state, message: `Return beside console ${station} to energize its circuit.` };
    const report = circuits.read(station, state.wiring[station]);
    if (!report.solved) return { state, message: report.message };
    return { state: { ...state, circuits: { ...state.circuits, [station]: true } }, message: `Circuit ${station} restored and saved. Its diagnostic report is now readable; apply the repair below.` };
  }
  function operate(state, station, choices = {}) {
    const result = message => ({ state, message });
    if (state.defeated) return result("Warden disabled. Checkpoint saved.");
    if (!near(state, station)) return result(`Move beside console ${station} to apply this operation. You can keep reading while dodging.`);
    if (station === "W") return { state: { ...state, power: state.power === "blue" ? "red" : "blue" }, message: state.power === "blue" ? "RED power: R open, T closed." : "BLUE power: T open, R closed." };
    if (circuits.boards[station] && !state.circuits[station]) return result(`E_CONTROL_POWER: restore console ${station}'s wire circuit before applying its repair.`);
    if (station === "M") {
      if (choices.worker !== "ECHO" || choices.policy !== "QUARANTINE") return result("E_WORKER_LOCK: the selected operation does not release the watchdog. Consult this console's diagnostic report.");
      return { state: { ...state, watchdog: true }, message: "ECHO and its startup entry quarantined. Maintenance door D unlocked. Route console N is now accessible." };
    }
    if (station === "N") {
      if (!state.watchdog) return result("E_WATCHDOG_LOCK: quarantine the scheduler's rogue worker first.");
      if (choices.carrier !== "AMBER" || choices.checksum !== "C7") return result("E_ROUTE_SIGNATURE: carrier and checksum do not form a valid route. Existing repairs are unchanged.");
      return { state: { ...state, route: true }, message: "Route restored. Gate G unlocked. Crate on P holds Q open; power routing controls R and T." };
    }
    if (station === "O") {
      if (!state.route) return result("E_ARCHIVE_OFFLINE: repair the network route before merging the archive.");
      if (choices.snapshot !== "7" || choices.journal !== "MERGE") return result("E_JOURNAL_CONFLICT: use the diagnosed generation and preserve the live authorizations. Archive unchanged.");
      return { state: { ...state, archive: true }, message: "Archive merged. Gate X unlocked. Shutdown sequence recovered: GROUND → ISOLATE → HALT. Reach console F to execute it." };
    }
    if (station === "F") {
      if (!state.watchdog || !state.route || !state.archive) return result("E_CORE_INTERLOCK: scheduler, route, and archive repairs must all be complete.");
      if (choices.sequence?.join("/") !== "GROUND/ISOLATE/HALT") return result("E_SEQUENCE: shutdown sequence rejected. Review the recovered archive report.");
      return { state: { ...state, defeated: true }, message: "WARDEN CONTROL CORE OFFLINE. Boss defeated. Progress saved; emergency keys have not been collected." };
    }
    return result("Unknown control console.");
  }
  window.HackuleanWardenModel = Object.freeze({ rows, cell, initial, restore, open, near, move, rotate, energize, operate });
})();
