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

describe('Profile validation schemas', () => {
  const { updateProfileSchema } = require('../src/validation/schemas');

  it('rejects an empty profile name', () => {
    assert.equal(updateProfileSchema.safeParse({ name: '   ' }).success, false);
  });

  it('trims profile names and city values', () => {
    const result = updateProfileSchema.safeParse({
      name: '  Malika  ',
      city: '  Ranchi  ',
    });
    assert.equal(result.success, true);
    assert.equal(result.data.name, 'Malika');
    assert.equal(result.data.city, 'Ranchi');
  });

  it('rejects unexpected profile fields', () => {
    assert.equal(
      updateProfileSchema.safeParse({ name: 'Malika', age: 22 }).success,
      false
    );
  });
});
