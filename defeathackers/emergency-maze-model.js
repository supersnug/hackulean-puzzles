(() => {
  const levels = [
    { name: "Linked Chambers", period: 1800, sweeps: [{ x: 7, y: 1, width: 5, height: 3 }, { x: 7, y: 6, width: 5, height: 2, offset: 2 }], rows: [
    "#############",
    "#S.a..#.....#",
    "#.....A..b..#",
    "#..C..#.....#",
    "#..P..###Q###",
    "#########B###",
    "#.....#.....#",
    "#..d..R..c..#",
    "###T#########",
    "#E....#######",
    "#############",
    ] },
    { name: "Crosswired Detour", period: 1750, sweeps: [{ x: 1, y: 5, width: 5, height: 3 }, { x: 7, y: 5, width: 5, height: 6, offset: 2 }], rows: [
      "#############",
      "#S.c..#E....#",
      "#.....#.....#",
      "#.....###T###",
      "###R#####B###",
      "#.....#.....#",
      "#..C..#..b..#",
      "#.....#.....#",
      "#..P.QA..d..#",
      "#..a..#.....#",
      "#.....#.....#",
      "#############",
    ] },
    { name: "Freight Transfer", period: 1700, sweeps: [{ x: 7, y: 1, width: 5, height: 3 }, { x: 7, y: 6, width: 5, height: 3, offset: 3 }], rows: [
      "#############",
      "#S....#.....#",
      "#..C..A..P..#",
      "#a....#..b..#",
      "#########Q###",
      "#########B###",
      "#.....#.....#",
      "#..d..R..c..#",
      "#.....#.....#",
      "###T#########",
      "#E....#######",
      "#############",
    ] },
    { name: "Split Supply", period: 1650, sweeps: [{ x: 7, y: 1, width: 5, height: 2 }, { x: 1, y: 4, width: 11, height: 3, offset: 5 }, { x: 7, y: 9, width: 5, height: 1, offset: 1 }], rows: [
      "#############",
      "#S.a..#..c..#",
      "#..C..T.....#",
      "#########A###",
      "#...........#",
      "#..d.....P..#",
      "#.....#..b..#",
      "###Q#########",
      "###B#########",
      "#.....R....E#",
      "#############",
    ] },
    { name: "Full Circuit", period: 1600, sweeps: [{ x: 6, y: 1, width: 8, height: 3 }, { x: 7, y: 8, width: 7, height: 2, offset: 3 }, { x: 1, y: 8, width: 5, height: 2, offset: 1 }], rows: [
      "###############",
      "#S.a.#..c.....#",
      "#.C..A..T.....#",
      "#....#..#..b..#",
      "#########...###",
      "#########.P.###",
      "###########Q###",
      "###########B###",
      "#..d..R.......#",
      "#.....#....c..#",
      "###T###########",
      "#E....#########",
      "###############",
    ] },
  ];
  levels.forEach(level => { Object.freeze(level.rows); level.sweeps.forEach(Object.freeze); Object.freeze(level.sweeps); Object.freeze(level); });
  function create(index = 0) {
    const level = levels[index] || levels[0], rows = level.rows;
    const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const cell = (x, y) => rows[y]?.[x] || "#";
    const same = (a, b) => a.x === b.x && a.y === b.y;
    function find(symbol) { const y = rows.findIndex(row => row.includes(symbol)); return { x: rows[y].indexOf(symbol), y }; }
    const initial = () => ({ player: find("S"), crate: find("C"), linked: false, power: "blue" });
    function open(tile, state) {
      if (tile === "A") return state.linked;
      if (tile === "B") return !state.linked;
      if (tile === "Q") return cell(state.crate.x, state.crate.y) === "P";
      if (tile === "R") return state.power === "red";
      if (tile === "T") return state.power === "blue";
      return tile !== "#";
    }
    function valid(state) {
      return state && [state.player, state.crate].every(p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && cell(p.x, p.y) !== "#") &&
        !same(state.player, state.crate) && typeof state.linked === "boolean" && ["red", "blue"].includes(state.power);
    }
    function step(state, action) {
      const next = { player: { ...state.player }, crate: { ...state.crate }, linked: state.linked, power: state.power };
      if (action === "interact") {
        const { x, y } = state.player;
        const nearby = [[x, y], [x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]];
        const switchTile = nearby.map(([cx, cy]) => cell(cx, cy)).find(tile => "abcd".includes(tile));
        if (!switchTile) return { state, changed: false, message: "Stand beside a linked button or a power switch to interact." };
        if ("ab".includes(switchTile)) {
          next.linked = !next.linked;
          return { state: next, changed: true, message: next.linked ? "Linked circuit: A OPEN / B CLOSED." : "Linked circuit: A CLOSED / B OPEN." };
        }
        next.power = next.power === "blue" ? "red" : "blue";
        return { state: next, changed: true, message: `Power routed ${next.power.toUpperCase()}: ${next.power === "red" ? "R OPEN / T CLOSED" : "R CLOSED / T OPEN"}.` };
      }
      const delta = directions[action];
      if (!delta) return { state, changed: false, message: "" };
      const destination = { x: state.player.x + delta[0], y: state.player.y + delta[1] };
      if (!open(cell(destination.x, destination.y), state)) return { state, changed: false, message: "That route is blocked." };
      if (same(destination, state.crate)) {
        const beyond = { x: destination.x + delta[0], y: destination.y + delta[1] };
        if (!open(cell(beyond.x, beyond.y), state)) return { state, changed: false, message: "The crate cannot move that way. Undo can recover a trapped crate." };
        next.crate = beyond;
      }
      next.player = destination;
      return { state: next, changed: true, message: cell(destination.x, destination.y) === "E" ? "Exit reached." : "" };
    }
    return Object.freeze({ level, rows, cell, initial, open, valid, step });
  }
  window.HackuleanMazeModel = Object.freeze({ ...create(0), levels: Object.freeze(levels), create });
})();
