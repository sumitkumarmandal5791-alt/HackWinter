'use strict';

const {
  DeleteCommand,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');
const { getConfig } = require('../config/env');
const { getDynamoDocumentClient } = require('../db/dynamoClient');
const { handleDropout } = require('../algorithms/dropoutAlgorithm');
const { createAuthenticatedApp, createLambdaHandler } = require('./lambdaAppFactory');
const { AppError, asyncHandler, errorMiddleware } = require('../utils/errors');
const { dropoutSchema } = require('../validation/schemas');

const MAX_TRANSACT_ITEMS = 100;

/**
 * Create isolated Express app for DropoutFunction.
 * Handles self-leave and organizer-initiated removals atomically without leaking assignments.
 */
function createDropoutApp(deps = {}) {
  const config = deps.config || getConfig();
  const docClient = deps.docClient || getDynamoDocumentClient();
  const app = createAuthenticatedApp(config, deps.authExtractor);

  async function processDropout({ eventId, callerId, targetUserId, isOrganizerAction, confirmRedraw }) {
    if (!config.tables.assignments) {
      throw new AppError(500, 'MISCONFIGURED', 'Assignments table is not configured.');
    }

    const [eventRes, targetRes] = await Promise.all([
      docClient.send(
        new GetCommand({
          TableName: config.tables.events,
          Key: { eventId },
        })
      ),
      docClient.send(
        new GetCommand({
          TableName: config.tables.participants,
          Key: { eventId, userId: targetUserId },
        })
      ),
    ]);

    const event = eventRes.Item;
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (isOrganizerAction && event.organizerId !== callerId) {
      throw new AppError(403, 'FORBIDDEN', 'Only the event organizer can remove participants.');
    }
    if (event.status === 'COMPLETED') {
      throw new AppError(
        409,
        'EVENT_COMPLETED',
        'Participants cannot be removed after the event is completed.'
      );
    }

    const targetParticipant = targetRes.Item;
    if (!targetParticipant) {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Participant not found in this event.');
    }
    if (targetParticipant.status !== 'ACTIVE') {
      throw new AppError(409, 'ALREADY_DROPPED', 'Participant has already left this event.');
    }

    const now = new Date().toISOString();
    const currentVersion = event.drawVersion ?? 0;

    // Pre-draw dropout: simply mark participant DROPPED atomically while verifying event stays OPEN.
    if (event.status === 'OPEN') {
      try {
        await docClient.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Update: {
                  TableName: config.tables.events,
                  Key: { eventId },
                  UpdateExpression: 'SET updatedAt = :now',
                  ConditionExpression: '#status = :expectedStatus AND drawVersion = :expectedVersion',
                  ExpressionAttributeNames: { '#status': 'status' },
                  ExpressionAttributeValues: {
                    ':now': now,
                    ':expectedStatus': 'OPEN',
                    ':expectedVersion': currentVersion,
                  },
                },
              },
              {
                Update: {
                  TableName: config.tables.participants,
                  Key: { eventId, userId: targetUserId },
                  UpdateExpression: 'SET #status = :dropped, droppedAt = :now',
                  ConditionExpression: 'attribute_exists(eventId) AND #status = :expectedStatus',
                  ExpressionAttributeNames: { '#status': 'status' },
                  ExpressionAttributeValues: {
                    ':dropped': 'DROPPED',
                    ':now': now,
                    ':expectedStatus': 'ACTIVE',
                  },
                },
              },
            ],
          })
        );
      } catch (err) {
        if (err && err.name === 'TransactionCanceledException') {
          throw new AppError(
            409,
            'CONCURRENT_MODIFICATION',
            'Event state changed during withdrawal. Please retry.'
          );
        }
        throw err;
      }

      return {
        action: 'LEFT_OPEN_EVENT',
        strategy: 'PRE_DRAW_DROP',
        newEventStatus: 'OPEN',
        affectedCount: 0,
      };
    }

    // Post-draw (status === 'DRAWN'): load current assignments and exclusions.
    const [assignmentsRes, restrictionsRes] = await Promise.all([
      docClient.send(
        new QueryCommand({
          TableName: config.tables.assignments,
          KeyConditionExpression: 'eventId = :eventId',
          ExpressionAttributeValues: { ':eventId': eventId },
        })
      ),
      docClient.send(
        new QueryCommand({
          TableName: config.tables.restrictions,
          KeyConditionExpression: 'eventId = :eventId',
          ExpressionAttributeValues: { ':eventId': eventId },
        })
      ),
    ]);

    const currentAssignments = (assignmentsRes.Items || []).map((a) => ({
      giverId: a.giverId,
      receiverId: a.receiverId,
    }));
    const exclusions = (restrictionsRes.Items || []).map((r) => ({
      giverId: r.giverId,
      receiverId: r.receiverId,
    }));

    // Only the organizer may authorize a full redraw of remaining participants.
    const canConfirmRedraw = Boolean(confirmRedraw) && event.organizerId === callerId;
    const outcome = handleDropout(currentAssignments, targetUserId, exclusions, {
      confirmRedraw: canConfirmRedraw,
    });

    if (outcome.action === 'REDRAW_REQUIRED') {
      throw new AppError(
        409,
        'REDRAW_REQUIRED',
        'Local rematching is blocked by exclusion rules. Organizer confirmation is required to run a full redraw.',
        {
          remainingCount: outcome.remainingParticipants.length,
          organizerActionRequired: event.organizerId !== callerId,
        }
      );
    }

    const transactItems = [
      {
        Update: {
          TableName: config.tables.events,
          Key: { eventId },
          UpdateExpression:
            'SET #status = :nextStatus, drawVersion = :nextVersion, lastRematchedAt = :now, updatedAt = :now',
          ConditionExpression: '#status = :expectedStatus AND drawVersion = :expectedVersion',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':nextStatus': outcome.newEventStatus,
            ':nextVersion': currentVersion + 1,
            ':now': now,
            ':expectedStatus': 'DRAWN',
            ':expectedVersion': currentVersion,
          },
        },
      },
      {
        Update: {
          TableName: config.tables.participants,
          Key: { eventId, userId: targetUserId },
          UpdateExpression: 'SET #status = :dropped, droppedAt = :now',
          ConditionExpression: 'attribute_exists(eventId) AND #status = :expectedStatus',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':dropped': 'DROPPED',
            ':now': now,
            ':expectedStatus': 'ACTIVE',
          },
        },
      },
      ...outcome.removedGiverIds.map((giverId) => ({
        Delete: {
          TableName: config.tables.assignments,
          Key: { eventId, giverId },
          ConditionExpression: 'attribute_exists(eventId) AND attribute_exists(giverId)',
        },
      })),
      ...outcome.changedAssignments.map((pair) => ({
        Put: {
          TableName: config.tables.assignments,
          Item: {
            eventId,
            giverId: pair.giverId,
            receiverId: pair.receiverId,
            updatedAt: now,
          },
          ConditionExpression: 'attribute_exists(eventId) AND attribute_exists(giverId)',
        },
      })),
    ];

    if (transactItems.length > MAX_TRANSACT_ITEMS) {
      throw new AppError(
        400,
        'TRANSACTION_LIMIT_EXCEEDED',
        'Full redraw exceeds DynamoDB atomic transaction size limit.'
      );
    }

    try {
      await docClient.send(new TransactWriteCommand({ TransactItems: transactItems }));
    } catch (err) {
      if (err && err.name === 'TransactionCanceledException') {
        throw new AppError(
          409,
          'CONCURRENT_MODIFICATION',
          'Another update occurred simultaneously. Please retry.'
        );
      }
      throw err;
    }

    // Never log assignment pairs or affected giver IDs (which would reveal predecessor identity).
    console.info(
      JSON.stringify({
        action: 'DROPOUT_PROCESSED',
        eventId,
        strategy: outcome.strategy,
        newEventStatus: outcome.newEventStatus,
        affectedCount: outcome.affectedUserIds.length,
      })
    );

    return {
      action: outcome.action,
      strategy: outcome.strategy,
      newEventStatus: outcome.newEventStatus,
      affectedCount: outcome.affectedUserIds.length,
    };
  }

  // Self-service withdrawal
  app.post(
    '/events/:eventId/leave',
    asyncHandler(async (req, res) => {
      const parsed = dropoutSchema.safeParse(req.body || {});
      if (!parsed.success) {
        throw parsed.error;
      }

      const result = await processDropout({
        eventId: req.params.eventId,
        callerId: req.user.userId,
        targetUserId: req.user.userId,
        isOrganizerAction: false,
        confirmRedraw: parsed.data.confirmRedraw,
      });
      res.json(result);
    })
  );

  // Organizer removes a participant
  app.delete(
    '/events/:eventId/participants/:userId',
    asyncHandler(async (req, res) => {
      const bodyConfirm = req.body && typeof req.body === 'object' ? req.body.confirmRedraw : undefined;
      const queryConfirm = req.query.confirmRedraw === 'true';
      const parsed = dropoutSchema.safeParse({
        confirmRedraw: bodyConfirm !== undefined ? bodyConfirm : queryConfirm,
      });
      if (!parsed.success) {
        throw parsed.error;
      }

      const result = await processDropout({
        eventId: req.params.eventId,
        callerId: req.user.userId,
        targetUserId: req.params.userId,
        isOrganizerAction: true,
        confirmRedraw: parsed.data.confirmRedraw,
      });
      res.json(result);
    })
  );

  // Organizer permanently deletes an event and all associated participants, restrictions, and assignments
  app.delete(
    '/events/:eventId',
    asyncHandler(async (req, res) => {
      if (!config.tables.assignments) {
        throw new AppError(500, 'MISCONFIGURED', 'Assignments table is not configured.');
      }

      const eventId = req.params.eventId;
      const callerId = req.user.userId;

      const eventRes = await docClient.send(
        new GetCommand({
          TableName: config.tables.events,
          Key: { eventId },
        })
      );

      const event = eventRes.Item;
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (event.organizerId !== callerId) {
        throw new AppError(403, 'FORBIDDEN', 'Only the event organizer can delete this event.');
      }

      const [participantsRes, restrictionsRes, assignmentsRes] = await Promise.all([
        docClient.send(
          new QueryCommand({
            TableName: config.tables.participants,
            KeyConditionExpression: 'eventId = :eventId',
            ExpressionAttributeValues: { ':eventId': eventId },
          })
        ),
        docClient.send(
          new QueryCommand({
            TableName: config.tables.restrictions,
            KeyConditionExpression: 'eventId = :eventId',
            ExpressionAttributeValues: { ':eventId': eventId },
          })
        ),
        docClient.send(
          new QueryCommand({
            TableName: config.tables.assignments,
            KeyConditionExpression: 'eventId = :eventId',
            ExpressionAttributeValues: { ':eventId': eventId },
          })
        ),
      ]);

      const childDeletes = [
        ...(participantsRes.Items || []).map((p) => ({
          Delete: {
            TableName: config.tables.participants,
            Key: { eventId, userId: p.userId },
          },
        })),
        ...(restrictionsRes.Items || []).map((r) => ({
          Delete: {
            TableName: config.tables.restrictions,
            Key: { eventId, restrictionId: r.restrictionId },
          },
        })),
        ...(assignmentsRes.Items || []).map((a) => ({
          Delete: {
            TableName: config.tables.assignments,
            Key: { eventId, giverId: a.giverId },
          },
        })),
      ];

      const eventDeleteOp = {
        Delete: {
          TableName: config.tables.events,
          Key: { eventId },
          ConditionExpression: 'attribute_exists(eventId) AND organizerId = :organizerId',
          ExpressionAttributeValues: { ':organizerId': callerId },
        },
      };

      const allOps = [...childDeletes, eventDeleteOp];

      if (allOps.length <= MAX_TRANSACT_ITEMS) {
        try {
          await docClient.send(new TransactWriteCommand({ TransactItems: allOps }));
        } catch (err) {
          if (err && err.name === 'TransactionCanceledException') {
            throw new AppError(
              409,
              'CONCURRENT_MODIFICATION',
              'Event could not be deleted because it was modified concurrently.'
            );
          }
          throw err;
        }
      } else {
        for (const op of childDeletes) {
          await docClient.send(new DeleteCommand(op.Delete));
        }
        await docClient.send(new DeleteCommand(eventDeleteOp.Delete));
      }

      res.json({ deleted: true, eventId });
    })
  );

  app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found.')));
  app.use(errorMiddleware);

  return app;
}

const handler = createLambdaHandler(createDropoutApp);

module.exports = {
  createDropoutApp,
  handler,
};
