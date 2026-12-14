(() => {
  const { random, shuffle } = window.HackuleanPuzzleVariants;
  const names = ["Alpha", "Beta", "Gamma", "Delta"];
  const assignments = Array.from({ length: 16 }, (_, mask) => names.map((_, index) => Boolean(mask & (1 << index))));
  const rule = (text, test) => ({ text, test });
  const same = (a, b) => rule(`${names[a]} and ${names[b]} have the same role.`, roles => roles[a] === roles[b]);
  const different = (a, b) => rule(`${names[a]} and ${names[b]} have different roles.`, roles => roles[a] !== roles[b]);
  const bothLiars = (a, b) => rule(`${names[a]} and ${names[b]} are both liars.`, roles => !roles[a] && !roles[b]);
  const bothTruthful = (a, b) => rule(`${names[a]} and ${names[b]} are both truthful.`, roles => roles[a] && roles[b]);
  const anyTruthful = (a, b) => rule(`At least one of ${names[a]} and ${names[b]} is truthful.`, roles => roles[a] || roles[b]);
  const implies = (a, b) => rule(`If ${names[a]} is truthful, then ${names[b]} is truthful.`, roles => !roles[a] || roles[b]);
  const oneOther = speaker => rule("Exactly one of the other three assistants tells the truth.",
    roles => roles.filter((truth, index) => truth && index !== speaker).length === 1);

  function original(order) {
    const [alpha, beta, gamma, delta] = order;
    const clues = [];
    clues[alpha] = [different(gamma, delta), oneOther(alpha)];
    clues[beta] = [bothLiars(alpha, gamma), bothLiars(gamma, delta)];
    clues[gamma] = [anyTruthful(alpha, delta), implies(beta, delta)];
    clues[delta] = [different(alpha, gamma), same(beta, gamma)];
    return clues;
  }

  function possibleStatements(speaker) {
    const others = names.map((_, index) => index).filter(index => index !== speaker);
    const statements = [oneOther(speaker)];
    others.forEach((a, i) => {
      others.slice(i + 1).forEach(b => {
        statements.push(same(a, b), different(a, b), bothLiars(a, b), bothTruthful(a, b), anyTruthful(a, b), implies(a, b), implies(b, a));
      });
    });
    return statements;
  }

  function solutions(clues) {
    return assignments.filter(roles => clues.every((pair, speaker) => pair.every(clue => clue.test(roles) === roles[speaker])));
  }

  function forRun(seed) {
    const int = random(seed);
    const indices = names.map((_, index) => index);
    const roleOrder = seed ? shuffle(indices, int) : indices;
    const roles = names.map((_, index) => index === roleOrder[0] || index === roleOrder[2]);
    const order = seed ? shuffle(indices, int) : indices;
    let clues = original(roleOrder);
    if (seed) {
      const options = indices.map(speaker => possibleStatements(speaker).filter(clue => clue.test(roles) === roles[speaker]));
      for (let attempt = 0; attempt < 48; attempt++) {
        const candidate = options.map(pool => shuffle(pool, int).slice(0, 2));
        if (solutions(candidate).length === 1) {
          clues = candidate;
          break;
        }
      }
    }
    return { names, order, clues, answers: roles.map(truth => truth ? "truth" : "lie") };
  }

  window.HackuleanAssistantPuzzle = Object.freeze({ forRun, solutions });
})();
