'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getConfig } = require('../src/config/env');
const { createDynamoDocumentClient } = require('../src/db/dynamoClient');

describe('config/env', () => {
  it('throws if AWS_REGION is missing', () => {
    assert.throws(() => getConfig({}), /AWS_REGION/);
  });

  it('builds environment-isolated table names and leaves assignments null when unset', () => {
    const cfg = getConfig({ AWS_REGION: 'ap-southeast-2', APP_ENV: 'prod' });
    assert.equal(cfg.awsRegion, 'ap-southeast-2');
    assert.equal(cfg.appEnv, 'prod');
    assert.equal(cfg.tables.events, 'SecretSanta-Events-prod');
    assert.equal(cfg.tables.assignments, null);
  });

  it('respects explicit table overrides and local DynamoDB endpoint', () => {
    const cfg = getConfig({
      AWS_REGION: 'ap-southeast-2',
      DYNAMODB_ENDPOINT: 'http://localhost:8000',
      ASSIGNMENTS_TABLE: 'CustomAssignments',
    });
    assert.equal(cfg.dynamoDbEndpoint, 'http://localhost:8000');
    assert.equal(cfg.tables.assignments, 'CustomAssignments');

    const docClient = createDynamoDocumentClient(cfg);
    assert.equal(typeof docClient.send, 'function');
  });

  it('supports single and comma-separated ALLOWED_ORIGIN values', () => {
    const single = getConfig({ AWS_REGION: 'ap-southeast-2', ALLOWED_ORIGIN: 'http://localhost:5173' });
    assert.equal(single.allowedOrigin, 'http://localhost:5173');

    const multi = getConfig({
      AWS_REGION: 'ap-southeast-2',
      ALLOWED_ORIGIN: 'https://secret-santa.example.com, http://localhost:5173 ',
    });
    assert.deepEqual(multi.allowedOrigin, ['https://secret-santa.example.com', 'http://localhost:5173']);
  });
});

describe('infra/template.yaml security invariants', () => {
  it('isolates AssignmentsTable from CoreApiFunction', () => {
    const templatePath = path.resolve(__dirname, '../../infra/template.yaml');
    const yamlText = fs.readFileSync(templatePath, 'utf8');

    const coreStart = yamlText.indexOf('CoreApiFunction:');
    const drawStart = yamlText.indexOf('DrawFunction:');
    assert.ok(coreStart !== -1 && drawStart !== -1);

    const coreBlock = yamlText.slice(coreStart, drawStart);
    assert.equal(
      coreBlock.includes('AssignmentsTable'),
      false,
      'CoreApiFunction must NEVER have IAM policies or env vars referencing AssignmentsTable'
    );
  });
});
