'use strict';

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');
const { getConfig } = require('../config/env');

let cachedDocClient = null;

/**
 * Build a DynamoDBDocumentClient configured for AWS Lambda or DynamoDB Local.
 * Reuses the client across warm Lambda invocations.
 * @param {object} [overrideConfig]
 * @returns {DynamoDBDocumentClient}
 */
function createDynamoDocumentClient(overrideConfig) {
  const cfg = overrideConfig || getConfig();
  const clientOptions = {
    region: cfg.awsRegion,
  };

  if (cfg.dynamoDbEndpoint) {
    clientOptions.endpoint = cfg.dynamoDbEndpoint;
  }

  const rawClient = new DynamoDBClient(clientOptions);
  return DynamoDBDocumentClient.from(rawClient, {
    marshallOptions: {
      removeUndefinedValues: true,
      convertEmptyValues: false,
    },
  });
}

function getDynamoDocumentClient() {
  if (!cachedDocClient) {
    cachedDocClient = createDynamoDocumentClient();
  }
  return cachedDocClient;
}

module.exports = {
  createDynamoDocumentClient,
  getDynamoDocumentClient,
};
