(() => {
  function newSeed() {
    return Math.floor(Math.random() * 0xffffffff) + 1;
  }

  function restoreSeed(saved) {
    return Number.isInteger(saved) && saved >= 0 && saved <= 0xffffffff ? saved : 0;
  }

  function random(seed) {
    let state = seed >>> 0;
    return function int(limit) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return Math.floor(state / 0x100000000 * limit);
    };
  }

  function shuffle(values, int) {
    const order = [...values];
    for (let i = order.length - 1; i > 0; i--) {
      const j = int(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  window.HackuleanPuzzleVariants = Object.freeze({ newSeed, restoreSeed, random, shuffle });
})();
