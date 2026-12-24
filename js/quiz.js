function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const WANKO_ACCURACY = 0.8;

// お助けごとに、選択肢を選ぶ方法
const pickers = {
  furu: ({ choices }, random) => shuffle(choices, random).slice(0, 2),
  wanko: ({ question: { answer, others } }, random) =>
    [random() < WANKO_ACCURACY ? answer : others[Math.floor(random() * others.length)]],
  tanuki: () => [],
};

export function createQuiz(questions, random = Math.random) {
  const items = questions.map((question) => ({
    question,
    choices: shuffle([question.answer, ...question.others], random),
  }));
  let index = 0;
  let score = 0;
  let answered = false;
  let help = null;
  const usedHelps = new Set();

  const canUseHelp = () =>
    !answered && help === null && usedHelps.size < Object.keys(pickers).length;

  return {
    get index() { return index; },
    get score() { return score; },
    get finished() { return index >= items.length; },
    get help() { return help; },
    get canUseHelp() { return canUseHelp(); },
    isHelpUsed: (id) => usedHelps.has(id),
    current: () => items[index],
    useHelp(id) {
      if (!canUseHelp() || usedHelps.has(id)) return null;
      const picked = pickers[id](items[index], random);
      usedHelps.add(id);
      help = { id, picks: items[index].choices.filter((choice) => picked.includes(choice)) };
      return help;
    },
    answer(choice) {
      if (answered) return null;
      answered = true;
      const correct = choice === items[index].question.answer;
      if (correct) score++;
      return { correct };
    },
    next() {
      if (!answered) return;
      index++;
      answered = false;
      help = null;
    },
  };
}
