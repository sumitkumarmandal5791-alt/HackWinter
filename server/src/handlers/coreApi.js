'use strict';

const express = require('express');
const cors = require('cors');
const { getConfig } = require('../config/env');
const { getDynamoDocumentClient } = require('../db/dynamoClient');
const { createSecretSantaRepo } = require('../repositories/secretSantaRepo');
const { createAmazonProductService } = require('../services/amazonProductService');
const { createAuthMiddleware } = require('../middleware/auth');
const { createLambdaHandler } = require('./lambdaAppFactory');
const { AppError, asyncHandler, validateBody, errorMiddleware } = require('../utils/errors');
const {
  updateProfileSchema,
  createEventSchema,
  joinInviteSchema,
  createRestrictionSchema,
  addWishlistItemSchema,
  updateWishlistSchema,
} = require('../validation/schemas');

/**
 * Create Express application for CoreApiFunction (Users, Events, Invites, Participants, Restrictions).
 * Intentionally excludes AssignmentsTable and assignment endpoints for IAM isolation.
 */
function createCoreApp(deps = {}) {
  const config = deps.config || getConfig();
  const docClient = deps.docClient || getDynamoDocumentClient();
  const repo = deps.repo || createSecretSantaRepo(docClient, config.tables);
  const productService =
    deps.productService ||
    createAmazonProductService({ amazonCreators: config.amazonCreators });
  const authMiddleware = createAuthMiddleware(deps.authExtractor);

  const app = express();
  app.use(
    cors({
      origin: config.allowedOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    })
  );
  app.use(express.json({ limit: '64kb' }));
  app.use(authMiddleware);

  async function requireEventMember(eventId, userId) {
    const event = await repo.getEventById(eventId);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    const participant = await repo.getParticipant(eventId, userId);
    if (event.organizerId !== userId && !participant) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have access to this event.');
    }
    return { event, participant };
  }

  async function requireOrganizer(eventId, userId) {
    const event = await repo.getEventById(eventId);
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    if (event.organizerId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Only the event organizer can perform this action.');
    }
    return event;
  }

  // ---- User Profile ----
  app.get(
    '/me',
    asyncHandler(async (req, res) => {
      const existing = await repo.getUserById(req.user.userId);
      res.json({
        user: existing || {
          userId: req.user.userId,
          email: req.user.email,
          name: req.user.name,
        },
      });
    })
  );

  app.put(
    '/me',
    validateBody(updateProfileSchema),
    asyncHandler(async (req, res) => {
      const updated = await repo.upsertUserProfile({
        userId: req.user.userId,
        email: req.user.email,
        name: req.body.name,
        city: req.body.city,
        address: req.body.address,
      });
      res.json({ user: updated });
    })
  );

  // ---- Events ----
  app.post(
    '/events',
    validateBody(createEventSchema),
    asyncHandler(async (req, res) => {
      const result = await repo.createEvent({
        organizer: req.user,
        input: req.body,
      });
      res.status(201).json(result);
    })
  );

  app.get(
    '/events',
    asyncHandler(async (req, res) => {
      const events = await repo.listUserEvents(req.user.userId);
      res.json({ events });
    })
  );

  app.get(
    '/events/:eventId',
    asyncHandler(async (req, res) => {
      const { event, participant } = await requireEventMember(req.params.eventId, req.user.userId);
      const participants = await repo.listParticipants(event.eventId);
      res.json({
        event,
        isOrganizer: event.organizerId === req.user.userId,
        myParticipation: participant
          ? {
              status: participant.status,
              displayName: participant.displayName,
              city: participant.city || null,
              hasWishlist: Array.isArray(participant.wishlist) && participant.wishlist.length > 0,
            }
          : null,
        participants,
      });
    })
  );

  // ---- Invites & Registration ----
  app.get(
    '/invites/:inviteCode',
    asyncHandler(async (req, res) => {
      const event = await repo.getEventByInviteCode(req.params.inviteCode);
      if (!event) {
        throw new AppError(404, 'INVITE_NOT_FOUND', 'Invalid or expired invitation link.');
      }
      const existingParticipant = await repo.getParticipant(event.eventId, req.user.userId);
      res.json({
        event: {
          eventId: event.eventId,
          name: event.name,
          description: event.description || null,
          budget: event.budget,
          currency: event.currency,
          registrationDeadline: event.registrationDeadline || null,
          exchangeDate: event.exchangeDate || null,
          status: event.status,
        },
        alreadyJoined: Boolean(existingParticipant),
        isOrganizer: event.organizerId === req.user.userId,
      });
    })
  );

  app.post(
    '/invites/:inviteCode/join',
    validateBody(joinInviteSchema),
    asyncHandler(async (req, res) => {
      const event = await repo.getEventByInviteCode(req.params.inviteCode);
      if (!event) {
        throw new AppError(404, 'INVITE_NOT_FOUND', 'Invalid or expired invitation link.');
      }
      if (event.status !== 'OPEN') {
        throw new AppError(409, 'EVENT_NOT_OPEN', 'This event is no longer accepting new participants.');
      }
      if (event.registrationDeadline && Date.now() > Date.parse(event.registrationDeadline)) {
        throw new AppError(409, 'REGISTRATION_CLOSED', 'The registration deadline for this event has passed.');
      }

      const participant = await repo.joinEvent({
        event,
        user: req.user,
        displayName: req.body.displayName,
        city: req.body.city,
        address: req.body.address,
      });

      res.status(201).json({
        participant: {
          eventId: participant.eventId,
          userId: participant.userId,
          displayName: participant.displayName,
          city: participant.city || null,
          address: participant.address || null,
          status: participant.status,
          joinedAt: participant.joinedAt,
        },
      });
    })
  );

  // ---- Participants ----
  app.get(
    '/events/:eventId/participants',
    asyncHandler(async (req, res) => {
      await requireEventMember(req.params.eventId, req.user.userId);
      const participants = await repo.listParticipants(req.params.eventId);
      res.json({ participants });
    })
  );

  // ---- Private Wishlists (Participant Self Only) ----
  app.get(
    '/events/:eventId/my-wishlist',
    asyncHandler(async (req, res) => {
      const event = await repo.getEventById(req.params.eventId);
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      const participant = await repo.getParticipant(event.eventId, req.user.userId);
      if (!participant) {
        throw new AppError(403, 'FORBIDDEN', 'Only event participants have a wishlist.');
      }
      res.json({
        items: participant.wishlist || [],
        updatedAt: participant.wishlistUpdatedAt || null,
      });
    })
  );

  function assertWishlistWithinBudget(event, items = []) {
    const budget = Number(event?.budget);
    if (!Number.isFinite(budget) || budget <= 0) return;
    const currency = event.currency || 'INR';

    let total = 0;
    for (const item of items) {
      const rawPrice = item.price !== undefined ? item.price : item.priceHint;
      if (rawPrice !== undefined && rawPrice !== null) {
        const num = Number(rawPrice);
        if (Number.isFinite(num) && num > budget) {
          throw new AppError(
            400,
            'BUDGET_EXCEEDED',
            `"${item.title}" (${currency} ${num}) exceeds the event budget of ${currency} ${budget}.`
          );
        }
        if (Number.isFinite(num) && num > 0) {
          total += num;
        }
      }
    }

    if (total > budget) {
      throw new AppError(
        400,
        'BUDGET_EXCEEDED',
        `Total wishlist value (${currency} ${total}) cannot exceed the event budget of ${currency} ${budget}.`
      );
    }
  }

  app.put(
    '/events/:eventId/my-wishlist',
    validateBody(updateWishlistSchema),
    asyncHandler(async (req, res) => {
      const event = await repo.getEventById(req.params.eventId);
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (event.status === 'COMPLETED') {
        throw new AppError(
          409,
          'EVENT_COMPLETED',
          'Wishlists cannot be edited after the event is completed.'
        );
      }

      const participant = await repo.getParticipant(event.eventId, req.user.userId);
      if (!participant || participant.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only active participants can update their wishlist.'
        );
      }

      assertWishlistWithinBudget(event, req.body.items);

      const updated = await repo.updateWishlist(event.eventId, req.user.userId, req.body.items);
      res.json({
        items: updated.wishlist || [],
        updatedAt: updated.wishlistUpdatedAt || null,
      });
    })
  );

  app.post(
    '/events/:eventId/my-wishlist/items',
    validateBody(addWishlistItemSchema),
    asyncHandler(async (req, res) => {
      const event = await repo.getEventById(req.params.eventId);
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (event.status === 'COMPLETED') {
        throw new AppError(
          409,
          'EVENT_COMPLETED',
          'Wishlists cannot be edited after the event is completed.'
        );
      }

      const participant = await repo.getParticipant(event.eventId, req.user.userId);
      if (!participant || participant.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only active participants can update their wishlist.'
        );
      }

      assertWishlistWithinBudget(event, [...(participant.wishlist || []), req.body]);

      const { item, updated } = await repo.addWishlistItem(
        event.eventId,
        req.user.userId,
        req.body
      );
      res.status(201).json({
        item,
        items: updated.wishlist || [],
        updatedAt: updated.wishlistUpdatedAt || null,
      });
    })
  );

  app.delete(
    '/events/:eventId/my-wishlist/items/:itemId',
    asyncHandler(async (req, res) => {
      const event = await repo.getEventById(req.params.eventId);
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
      }
      if (event.status === 'COMPLETED') {
        throw new AppError(
          409,
          'EVENT_COMPLETED',
          'Wishlists cannot be edited after the event is completed.'
        );
      }

      const participant = await repo.getParticipant(event.eventId, req.user.userId);
      if (!participant || participant.status !== 'ACTIVE') {
        throw new AppError(
          403,
          'FORBIDDEN',
          'Only active participants can update their wishlist.'
        );
      }

      const itemId = decodeURIComponent(req.params.itemId);
      const updated = await repo.removeWishlistItem(event.eventId, req.user.userId, itemId);
      res.json({
        items: updated.wishlist || [],
        updatedAt: updated.wishlistUpdatedAt || null,
      });
    })
  );

  // ---- Gift Marketplace Product Search (Authenticated, Server-Side Credentials Only) ----
  app.get(
    '/products/search',
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim().toUpperCase() : 'ALL';
      const rawMin = req.query.minPrice;
      const rawMax = req.query.maxPrice;
      const minPrice = rawMin !== undefined && rawMin !== '' ? Number(rawMin) : undefined;
      const maxPrice = rawMax !== undefined && rawMax !== '' ? Number(rawMax) : undefined;
      const page = req.query.page !== undefined ? Math.max(1, Math.min(10, Number(req.query.page) || 1)) : 1;

      if (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'minPrice must be a non-negative number.');
      }
      if (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
        throw new AppError(400, 'VALIDATION_ERROR', 'maxPrice must be a non-negative number.');
      }
      if (minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice) {
        throw new AppError(400, 'VALIDATION_ERROR', 'maxPrice must be greater than or equal to minPrice.');
      }

      const result = await productService.searchProducts({
        q,
        category,
        minPrice,
        maxPrice,
        page,
      });
      res.json(result);
    })
  );

  // ---- Exclusion Rules (Organizer Only, while OPEN) ----
  app.get(
    '/events/:eventId/restrictions',
    asyncHandler(async (req, res) => {
      await requireOrganizer(req.params.eventId, req.user.userId);
      const restrictions = await repo.listRestrictions(req.params.eventId);
      res.json({ restrictions });
    })
  );

  app.post(
    '/events/:eventId/restrictions',
    validateBody(createRestrictionSchema),
    asyncHandler(async (req, res) => {
      const event = await requireOrganizer(req.params.eventId, req.user.userId);
      if (event.status !== 'OPEN') {
        throw new AppError(
          409,
          'EVENT_ALREADY_DRAWN',
          'Exclusions cannot be modified after the draw has been generated.'
        );
      }

      const { giverId, receiverId, bidirectional } = req.body;
      const [giver, receiver] = await Promise.all([
        repo.getParticipant(event.eventId, giverId),
        repo.getParticipant(event.eventId, receiverId),
      ]);

      if (!giver || giver.status !== 'ACTIVE' || !receiver || receiver.status !== 'ACTIVE') {
        throw new AppError(
          400,
          'PARTICIPANT_NOT_ACTIVE',
          'Both giver and receiver must be active participants in this event.'
        );
      }

      const restrictions = await repo.addRestrictions({
        eventId: event.eventId,
        giverId,
        receiverId,
        bidirectional,
      });

      res.status(201).json({ restrictions });
    })
  );

  app.delete(
    '/events/:eventId/restrictions/:restrictionId',
    asyncHandler(async (req, res) => {
      const event = await requireOrganizer(req.params.eventId, req.user.userId);
      if (event.status !== 'OPEN') {
        throw new AppError(
          409,
          'EVENT_ALREADY_DRAWN',
          'Exclusions cannot be modified after the draw has been generated.'
        );
      }

      const restrictionId = decodeURIComponent(req.params.restrictionId);
      await repo.deleteRestriction(event.eventId, restrictionId);
      res.status(204).send();
    })
  );

  app.post(
    '/events/:eventId/complete',
    asyncHandler(async (req, res) => {
      const event = await requireOrganizer(req.params.eventId, req.user.userId);
      if (event.status !== 'DRAWN') {
        throw new AppError(
          409,
          'EVENT_CANNOT_COMPLETE',
          'Only a drawn event can be marked as completed.'
        );
      }
      const updated = await repo.markEventCompleted(event.eventId);
      res.json({ event: updated });
    })
  );

  app.use((_req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', 'Route not found.'));
  });
  app.use(errorMiddleware);

  return app;
}

const handler = createLambdaHandler(createCoreApp);

module.exports = {
  createCoreApp,
  handler,
};
