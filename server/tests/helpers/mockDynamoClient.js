'use strict';

/**
 * Isolated in-memory DynamoDB DocumentClient test double for automated tests ONLY.
 * Models Get, Put, Update, Delete, Query (including GSIs), and TransactWrite with ConditionExpressions.
 */
function createMockDynamoClient(tables) {
  const store = new Map();
  for (const name of Object.values(tables).filter(Boolean)) {
    store.set(name, new Map());
  }

  function getTable(tableName) {
    if (!store.has(tableName)) {
      store.set(tableName, new Map());
    }
    return store.get(tableName);
  }

  function makeKey(tableName, itemOrKey) {
    if (tableName === tables.users) return itemOrKey.userId;
    if (tableName === tables.events) return itemOrKey.eventId;
    if (tableName === tables.participants) return `${itemOrKey.eventId}#${itemOrKey.userId}`;
    if (tableName === tables.restrictions) return `${itemOrKey.eventId}#${itemOrKey.restrictionId}`;
    if (tableName === tables.assignments) return `${itemOrKey.eventId}#${itemOrKey.giverId}`;
    throw new Error(`Unknown table in mock: ${tableName}`);
  }

  function checkCondition(tableMap, key, conditionExpr, attrValues = {}, itemToCheck = null) {
    if (!conditionExpr) return true;
    const existing = itemToCheck ?? tableMap.get(key);

    if (conditionExpr.includes('attribute_not_exists') && existing) {
      return false;
    }
    if (conditionExpr.includes('attribute_exists') && !existing) {
      return false;
    }
    if (conditionExpr.includes('#status = :expectedStatus')) {
      if (!existing || existing.status !== attrValues[':expectedStatus']) return false;
    }
    if (conditionExpr.includes('drawVersion = :expectedVersion')) {
      if (!existing || existing.drawVersion !== attrValues[':expectedVersion']) return false;
    }
    return true;
  }

  function applyUpdate(existing, updateExpr, attrValues = {}, attrNames = {}) {
    const updated = existing ? { ...existing } : {};
    if (!updateExpr) return updated;

    // Simple SET parser for test queries (`SET a = :x, #s = :y`)
    const setPart = updateExpr.replace(/^SET\s+/i, '').split(',');
    for (const clause of setPart) {
      const [rawField, rawVal] = clause.split('=').map((s) => s.trim());
      const field = rawField.startsWith('#') ? attrNames[rawField] || rawField : rawField;
      updated[field] = attrValues[rawVal];
    }
    return updated;
  }

  async function send(command) {
    const cmdName = command.constructor.name;
    const input = command.input;

    if (cmdName === 'GetCommand') {
      const tableMap = getTable(input.TableName);
      const item = tableMap.get(makeKey(input.TableName, input.Key));
      return { Item: item ? structuredClone(item) : undefined };
    }

    if (cmdName === 'PutCommand') {
      const tableMap = getTable(input.TableName);
      const key = makeKey(input.TableName, input.Item);
      if (!checkCondition(tableMap, key, input.ConditionExpression, input.ExpressionAttributeValues)) {
        const err = new Error('The conditional request failed');
        err.name = 'ConditionalCheckFailedException';
        throw err;
      }
      tableMap.set(key, structuredClone(input.Item));
      return {};
    }

    if (cmdName === 'UpdateCommand') {
      const tableMap = getTable(input.TableName);
      const key = makeKey(input.TableName, input.Key);
      if (!checkCondition(tableMap, key, input.ConditionExpression, input.ExpressionAttributeValues)) {
        const err = new Error('The conditional request failed');
        err.name = 'ConditionalCheckFailedException';
        throw err;
      }
      const next = applyUpdate(
        tableMap.get(key),
        input.UpdateExpression,
        input.ExpressionAttributeValues,
        input.ExpressionAttributeNames
      );
      tableMap.set(key, next);
      return { Attributes: structuredClone(next) };
    }

    if (cmdName === 'DeleteCommand') {
      const tableMap = getTable(input.TableName);
      const key = makeKey(input.TableName, input.Key);
      if (!checkCondition(tableMap, key, input.ConditionExpression, input.ExpressionAttributeValues)) {
        const err = new Error('The conditional request failed');
        err.name = 'ConditionalCheckFailedException';
        throw err;
      }
      tableMap.delete(key);
      return {};
    }

    if (cmdName === 'QueryCommand') {
      const tableMap = getTable(input.TableName);
      const items = Array.from(tableMap.values());
      const vals = input.ExpressionAttributeValues || {};

      let filtered = items;
      if (input.IndexName === 'InviteCodeIndex') {
        filtered = items.filter((it) => it.inviteCode === vals[':inviteCode']);
      } else if (input.IndexName === 'UserEventsIndex') {
        filtered = items.filter((it) => it.userId === vals[':userId']);
      } else if (input.IndexName === 'OrganizerEventsIndex') {
        filtered = items.filter((it) => it.organizerId === vals[':organizerId']);
      } else if (vals[':eventId'] !== undefined) {
        filtered = items.filter((it) => it.eventId === vals[':eventId']);
      }

      if (input.Limit) {
        filtered = filtered.slice(0, input.Limit);
      }
      return { Items: structuredClone(filtered) };
    }

    if (cmdName === 'TransactWriteCommand') {
      // Validate all conditions before mutating (atomic semantics).
      const staged = [];
      for (const op of input.TransactItems) {
        if (op.Put) {
          const tableMap = getTable(op.Put.TableName);
          const key = makeKey(op.Put.TableName, op.Put.Item);
          if (!checkCondition(tableMap, key, op.Put.ConditionExpression, op.Put.ExpressionAttributeValues)) {
            const err = new Error('Transaction cancelled due to conditional check');
            err.name = 'TransactionCanceledException';
            throw err;
          }
          staged.push(() => tableMap.set(key, structuredClone(op.Put.Item)));
        } else if (op.Update) {
          const tableMap = getTable(op.Update.TableName);
          const key = makeKey(op.Update.TableName, op.Update.Key);
          if (
            !checkCondition(tableMap, key, op.Update.ConditionExpression, op.Update.ExpressionAttributeValues)
          ) {
            const err = new Error('Transaction cancelled due to conditional check');
            err.name = 'TransactionCanceledException';
            throw err;
          }
          const next = applyUpdate(
            tableMap.get(key),
            op.Update.UpdateExpression,
            op.Update.ExpressionAttributeValues,
            op.Update.ExpressionAttributeNames
          );
          staged.push(() => tableMap.set(key, next));
        } else if (op.Delete) {
          const tableMap = getTable(op.Delete.TableName);
          const key = makeKey(op.Delete.TableName, op.Delete.Key);
          if (
            !checkCondition(tableMap, key, op.Delete.ConditionExpression, op.Delete.ExpressionAttributeValues)
          ) {
            const err = new Error('Transaction cancelled due to conditional check');
            err.name = 'TransactionCanceledException';
            throw err;
          }
          staged.push(() => tableMap.delete(key));
        }
      }
      for (const commit of staged) commit();
      return {};
    }

    throw new Error(`Unsupported command in mock DynamoDB client: ${cmdName}`);
  }

  return { send, _store: store };
}

module.exports = {
  createMockDynamoClient,
};
