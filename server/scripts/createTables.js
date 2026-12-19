'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
} = require('@aws-sdk/client-dynamodb');
const { getConfig } = require('../src/config/env');

for (const envPath of [
  path.resolve(__dirname, '../.env'),
  path.resolve(__dirname, '../../.env'),
]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

async function ensureTable(client, definition) {
  try {
    await client.send(new DescribeTableCommand({ TableName: definition.TableName }));
    console.info(`[setup-tables] Exists: ${definition.TableName}`);
    return;
  } catch (err) {
    if (err.name !== 'ResourceNotFoundException') {
      throw err;
    }
  }

  await client.send(new CreateTableCommand(definition));
  console.info(`[setup-tables] Created: ${definition.TableName}`);
}

async function main() {
  const config = getConfig();
  const client = new DynamoDBClient({
    region: config.awsRegion,
    ...(config.dynamoDbEndpoint ? { endpoint: config.dynamoDbEndpoint } : {}),
  });

  const assignmentsTable =
    config.tables.assignments || `SecretSanta-Assignments-${config.appEnv}`;

  const definitions = [
    {
      TableName: config.tables.users,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [{ AttributeName: 'userId', AttributeType: 'S' }],
      KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
    },
    {
      TableName: config.tables.events,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'eventId', AttributeType: 'S' },
        { AttributeName: 'inviteCode', AttributeType: 'S' },
        { AttributeName: 'organizerId', AttributeType: 'S' },
        { AttributeName: 'createdAt', AttributeType: 'S' },
      ],
      KeySchema: [{ AttributeName: 'eventId', KeyType: 'HASH' }],
      GlobalSecondaryIndexes: [
        {
          IndexName: 'InviteCodeIndex',
          KeySchema: [{ AttributeName: 'inviteCode', KeyType: 'HASH' }],
          Projection: { ProjectionType: 'ALL' },
        },
        {
          IndexName: 'OrganizerEventsIndex',
          KeySchema: [
            { AttributeName: 'organizerId', KeyType: 'HASH' },
            { AttributeName: 'createdAt', KeyType: 'RANGE' },
          ],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
    },
    {
      TableName: config.tables.participants,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'eventId', AttributeType: 'S' },
        { AttributeName: 'userId', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'eventId', KeyType: 'HASH' },
        { AttributeName: 'userId', KeyType: 'RANGE' },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: 'UserEventsIndex',
          KeySchema: [
            { AttributeName: 'userId', KeyType: 'HASH' },
            { AttributeName: 'eventId', KeyType: 'RANGE' },
          ],
          Projection: { ProjectionType: 'ALL' },
        },
      ],
    },
    {
      TableName: config.tables.restrictions,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'eventId', AttributeType: 'S' },
        { AttributeName: 'restrictionId', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'eventId', KeyType: 'HASH' },
        { AttributeName: 'restrictionId', KeyType: 'RANGE' },
      ],
    },
    {
      TableName: assignmentsTable,
      BillingMode: 'PAY_PER_REQUEST',
      AttributeDefinitions: [
        { AttributeName: 'eventId', AttributeType: 'S' },
        { AttributeName: 'giverId', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'eventId', KeyType: 'HASH' },
        { AttributeName: 'giverId', KeyType: 'RANGE' },
      ],
    },
  ];

  for (const def of definitions) {
    await ensureTable(client, def);
  }
  console.info('[setup-tables] Done.');
}

main().catch((err) => {
  console.error('[setup-tables] Failed:', err.message);
  process.exit(1);
});
