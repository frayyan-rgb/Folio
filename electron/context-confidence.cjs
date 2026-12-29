// The lowest score that counts as "this passage is enough to explain the text".
const CONFIDENCE_THRESHOLD = 0.7;

// Turns the model's Yes/No probabilities into a score from 0 to 1.
// Returns null when neither answer shows up, so the caller can fall back.
const getConfidenceScore = (topLogprobs) => {
  let yes = 0;
  let no = 0;

  for (const { token, logprob } of topLogprobs ?? []) {
    const answer = String(token).trim().toLowerCase();
    if (answer === "yes") yes += Math.exp(logprob);
    if (answer === "no") no += Math.exp(logprob);
  }

  const total = yes + no;
  return total > 0 ? yes / total : null;
};

// Goes through the contexts from smallest to largest and stops at the first
// one that scores high enough. The largest is never scored, because there is
// nothing more to read after it.
const chooseContext = async (contexts, scoreContext) => {
  const widest = contexts.length - 1;

  for (let index = 0; index < widest; index += 1) {
    const score = await scoreContext(contexts[index]);
    if (score === null) return contexts[Math.max(index, 1)];
    if (score >= CONFIDENCE_THRESHOLD) return contexts[index];
  }

  return contexts[widest];
};

module.exports = { CONFIDENCE_THRESHOLD, chooseContext, getConfidenceScore };
