const assert = require("node:assert/strict");
const test = require("node:test");
const {
  chooseContext,
  getConfidenceScore,
} = require("../electron/context-confidence.cjs");

const contexts = ["small", "medium", "large"];

const scoreFrom = (scores, scored = []) => async (context) => {
  scored.push(context);
  return scores[context];
};

test("confidence score compares the Yes and No probabilities", () => {
  const score = getConfidenceScore([
    { token: "Yes", logprob: Math.log(0.6) },
    { token: " yes", logprob: Math.log(0.2) },
    { token: "No", logprob: Math.log(0.2) },
    { token: "The", logprob: Math.log(0.1) },
  ]);

  assert.ok(Math.abs(score - 0.8) < 1e-9);
});

test("confidence score is null without a Yes or No", () => {
  assert.equal(getConfidenceScore([{ token: "The", logprob: -0.1 }]), null);
  assert.equal(getConfidenceScore(undefined), null);
});

test("a confident score keeps the smallest context", async () => {
  const scored = [];
  const context = await chooseContext(contexts, scoreFrom({ small: 0.9 }, scored));

  assert.equal(context, "small");
  assert.deepEqual(scored, ["small"]);
});

test("a low score reads more of the page", async () => {
  assert.equal(
    await chooseContext(contexts, scoreFrom({ small: 0.3, medium: 0.8 })),
    "medium",
  );
});

test("the largest context is used without scoring it", async () => {
  const scored = [];
  const context = await chooseContext(
    contexts,
    scoreFrom({ small: 0.1, medium: 0.2 }, scored),
  );

  assert.equal(context, "large");
  assert.deepEqual(scored, ["small", "medium"]);
});

test("a failed check falls back to the medium context", async () => {
  assert.equal(await chooseContext(contexts, async () => null), "medium");
});

test("a single context is used as it is", async () => {
  const scored = [];
  assert.equal(await chooseContext(["only"], scoreFrom({}, scored)), "only");
  assert.deepEqual(scored, []);
});
