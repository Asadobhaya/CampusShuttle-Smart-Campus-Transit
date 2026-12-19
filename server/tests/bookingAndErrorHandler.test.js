import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../middleware/errorHandler.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Regression — Error Handler Normalization', () => {
  it('maps Mongoose CastError to 400 with clean message', () => {
    const res = createMockRes();
    const err = { name: 'CastError', path: 'routeId', message: 'Cast to ObjectId failed' };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /routeId/);
  });

  it('maps Mongoose ValidationError to 400 with joined field messages', () => {
    const res = createMockRes();
    const err = {
      name: 'ValidationError',
      errors: {
        email: { message: 'Email is required.' },
        name: { message: 'Name is too short.' },
      },
    };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Email is required\./);
    assert.match(res.body.message, /Name is too short\./);
  });

  it('preserves explicit AppError status codes', () => {
    const res = createMockRes();
    const err = { statusCode: 409, message: 'Duplicate seat booking.' };
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 409);
    assert.equal(res.body.message, 'Duplicate seat booking.');
  });
});
