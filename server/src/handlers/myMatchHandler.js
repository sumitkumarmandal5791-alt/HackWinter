'use strict';

const { GetCommand } = require('@aws-sdk/lib-dynamodb');
const { getConfig } = require('../config/env');
const { getDynamoDocumentClient } = require('../db/dynamoClient');
const { createAuthenticatedApp, createLambdaHandler } = require('./lambdaAppFactory');
const { AppError, asyncHandler, errorMiddleware } = require('../utils/errors');

/**
 * Create isolated Express app for MyMatchFunction.
 * Reads ONLY the authenticated caller's single assignment and that recipient's wishlist.
 */
function createMyMatchApp(deps = {}) {
  const config = deps.config || getConfig();
  const docClient = deps.docClient || getDynamoDocumentClient();
  const app = createAuthenticatedApp(config, deps.authExtractor);

  app.get(
    '/events/:eventId/my-match',
    asyncHandler(async (req, res) => {
      if (!config.tables.assignments) {
        throw new AppError(500, 'MISCONFIGURED', 'Assignments table is not configured.');
      }

      const eventId = req.params.eventId;
      const callerId = req.user.userId;

      const [eventRes, callerParticipantRes] = await Promise.all([
        docClient.send(
          new GetCommand({
            TableName: config.tables.events,
            Key: { eventId },
          })
        ),
        docClient.send(
          new GetCommand({
            TableName: config.tables.participants,
            Key: { eventId, userId: callerId },
          })
        ),
      ]);

      const event = eventRes.Item;
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }

      const callerParticipant = callerParticipantRes.Item;
      if (!callerParticipant || callerParticipant.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only active participants in this event can view their match.'
        );
      }

      if (event.status !== 'DRAWN' && event.status !== 'COMPLETED') {
        throw new AppError(409, 'DRAW_NOT_READY', 'The Secret Santa draw has not run yet.');
      }

      const assignmentRes = await docClient.send(
        new GetCommand({
          TableName: config.tables.assignments,
          Key: { eventId, giverId: callerId },
        })
      );
      const assignment = assignmentRes.Item;
      if (!assignment) {
        throw new AppError(404, 'ASSIGNMENT_NOT_FOUND', 'No assignment found for your account.');
      }

      const [recipientRes, recipientProfileRes] = await Promise.all([
        docClient.send(
          new GetCommand({
            TableName: config.tables.participants,
            Key: { eventId, userId: assignment.receiverId },
          })
        ),
        config.tables.users
          ? docClient.send(
              new GetCommand({
                TableName: config.tables.users,
                Key: { userId: assignment.receiverId },
              })
            )
          : Promise.resolve({ Item: null }),
      ]);
      const recipient = recipientRes.Item;
      const recipientProfile = recipientProfileRes?.Item || null;
      if (!recipient) {
        throw new AppError(404, 'RECIPIENT_NOT_FOUND', 'Assigned recipient record not found.');
      }

      res.json({
        event: {
          eventId: event.eventId,
          name: event.name,
          budget: event.budget,
          currency: event.currency,
          exchangeDate: event.exchangeDate || null,
          status: event.status,
        },
        recipient: {
          userId: recipient.userId,
          displayName: recipient.displayName,
          city: recipient.city || recipientProfile?.city || null,
          address: recipient.address || recipientProfile?.address || null,
          wishlist: recipient.wishlist || [],
        },
      });
    })
  );

  app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found.')));
  app.use(errorMiddleware);

  return app;
}

const handler = createLambdaHandler(createMyMatchApp);

module.exports = {
  createMyMatchApp,
  handler,
};
