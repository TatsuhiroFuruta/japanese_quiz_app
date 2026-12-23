function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createQuiz(questions, random = Math.random) {
  const items = questions.map((question) => ({
    question,
    choices: shuffle([question.answer, ...question.others], random),
  }));
  let index = 0;
  let score = 0;
  let answered = false;

  return {
    get index() { return index; },
    get score() { return score; },
    get finished() { return index >= items.length; },
    current: () => items[index],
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
    },
  };
}
