const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  createEventSchema,
  createRestrictionSchema,
  joinInviteSchema,
} = require('../src/validation/schemas');

describe('API validation schemas', () => {
  it('rejects event names shorter than 3 characters', () => {
    const result = createEventSchema.safeParse({ name: 'AB', budget: 500 });
    assert.equal(result.success, false);
  });

  it('rejects negative event budgets', () => {
    const result = createEventSchema.safeParse({ name: 'Secret Santa', budget: -100 });
    assert.equal(result.success, false);
  });

  it('rejects self-restrictions', () => {
    const result = createRestrictionSchema.safeParse({
      giverId: 'user1',
      receiverId: 'user1',
    });
    assert.equal(result.success, false);
  });

  it('trims participant names when joining', () => {
    const result = joinInviteSchema.safeParse({ displayName: '  Malika  ' });
    assert.equal(result.success, true);
    assert.equal(result.data.displayName, 'Malika');
  });
});
