const test = require('node:test');
const assert = require('node:assert/strict');
const QuizQuestion = require('../models/QuizQuestion');
const { getPreviewQuestions } = require('../controllers/quizController');

test('quiz preview returns a random question from the latest 40 published questions', async () => {
  const originalAggregate = QuizQuestion.aggregate;
  const previewQuestion = { _id: 'question-id', prompt: 'Who built the ark?' };
  let pipeline;
  QuizQuestion.aggregate = async (stages) => {
    pipeline = stages;
    return [previewQuestion];
  };
  const response = {
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  let nextError;

  try {
    await getPreviewQuestions({}, response, (error) => { nextError = error; });
  } finally {
    QuizQuestion.aggregate = originalAggregate;
  }

  assert.ifError(nextError);
  assert.equal(pipeline[0].$match.archivedAt, null);
  assert.ok(pipeline[0].$match.publishAt.$lte instanceof Date);
  assert.deepEqual(pipeline[1], { $sort: { publishAt: -1, _id: 1 } });
  assert.deepEqual(pipeline[2], { $limit: 40 });
  assert.deepEqual(pipeline[3], { $sample: { size: 1 } });
  assert.deepEqual(response.payload, { success: true, data: [previewQuestion] });
});
