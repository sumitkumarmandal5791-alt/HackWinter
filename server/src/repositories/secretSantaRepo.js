'use strict';

const crypto = require('node:crypto');
const {
  GetCommand,
  PutCommand,
  UpdateCommand,
  QueryCommand,
  DeleteCommand,
  TransactWriteCommand,
} = require('@aws-sdk/lib-dynamodb');
const { AppError } = require('../utils/errors');

function isConditionalFailure(err) {
  return (
    err &&
    (err.name === 'ConditionalCheckFailedException' ||
      err.name === 'TransactionCanceledException')
  );
}

/**
 * Data access layer for Core API entities (Users, Events, Participants, Restrictions).
 * Intentionally has NO access to AssignmentsTable.
 */
function createSecretSantaRepo(docClient, tables) {
  async function getUserById(userId) {
    const res = await docClient.send(
      new GetCommand({
        TableName: tables.users,
        Key: { userId },
      })
    );
    return res.Item || null;
  }

  async function upsertUserProfile({ userId, email, name, city, address }) {
    const now = new Date().toISOString();
    const existing = await getUserById(userId);
    const item = {
      userId,
      email: email || existing?.email || null,
      name,
      ...(city ? { city } : existing?.city ? { city: existing.city } : {}),
      ...(address ? { address } : existing?.address ? { address: existing.address } : {}),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await docClient.send(
      new PutCommand({
        TableName: tables.users,
        Item: item,
      })
    );
    return item;
  }

  async function getEventById(eventId) {
    const res = await docClient.send(
      new GetCommand({
        TableName: tables.events,
        Key: { eventId },
      })
    );
    return res.Item || null;
  }

  async function getEventByInviteCode(inviteCode) {
    const res = await docClient.send(
      new QueryCommand({
        TableName: tables.events,
        IndexName: 'InviteCodeIndex',
        KeyConditionExpression: 'inviteCode = :inviteCode',
        ExpressionAttributeValues: {
          ':inviteCode': inviteCode,
        },
        Limit: 1,
      })
    );
    return res.Items && res.Items.length > 0 ? res.Items[0] : null;
  }

  async function createEvent({ organizer, input }) {
    const now = new Date().toISOString();
    const eventId = crypto.randomUUID();
    const inviteCode = crypto.randomBytes(6).toString('base64url');

    const eventItem = {
      eventId,
      name: input.name,
      ...(input.description ? { description: input.description } : {}),
      organizerId: organizer.userId,
      budget: input.budget,
      currency: input.currency,
      ...(input.registrationDeadline ? { registrationDeadline: input.registrationDeadline } : {}),
      ...(input.exchangeDate ? { exchangeDate: input.exchangeDate } : {}),
      status: 'OPEN',
      inviteCode,
      drawVersion: 0,
      createdAt: now,
      updatedAt: now,
    };

    const transactItems = [
      {
        Put: {
          TableName: tables.events,
          Item: eventItem,
          ConditionExpression: 'attribute_not_exists(eventId)',
        },
      },
    ];

    let organizerParticipant = null;
    if (input.organizerParticipates) {
      const profile = await getUserById(organizer.userId);
      const displayName =
        input.organizerDisplayName || profile?.name || organizer.name || organizer.email || 'Organizer';
      const city = input.organizerCity || profile?.city;
      const address = input.organizerAddress || profile?.address;

      organizerParticipant = {
        eventId,
        userId: organizer.userId,
        displayName,
        ...(city ? { city } : {}),
        ...(address ? { address } : {}),
        status: 'ACTIVE',
        wishlist: [],
        joinedAt: now,
      };

      transactItems.push({
        Put: {
          TableName: tables.participants,
          Item: organizerParticipant,
          ConditionExpression: 'attribute_not_exists(eventId) AND attribute_not_exists(userId)',
        },
      });
    }

    await docClient.send(
      new TransactWriteCommand({
        TransactItems: transactItems,
      })
    );

    return { event: eventItem, participant: organizerParticipant };
  }

  async function getParticipant(eventId, userId) {
    const res = await docClient.send(
      new GetCommand({
        TableName: tables.participants,
        Key: { eventId, userId },
      })
    );
    return res.Item || null;
  }

  async function joinEvent({ event, user, displayName, city, address }) {
    const now = new Date().toISOString();
    const profile = await getUserById(user.userId);
    const resolvedAddress = address || profile?.address;

    const participantItem = {
      eventId: event.eventId,
      userId: user.userId,
      displayName: displayName || profile?.name || user.name || user.email || 'Participant',
      ...(city || profile?.city ? { city: city || profile.city } : {}),
      ...(resolvedAddress ? { address: resolvedAddress } : {}),
      status: 'ACTIVE',
      wishlist: [],
      joinedAt: now,
    };

    try {
      await docClient.send(
        new PutCommand({
          TableName: tables.participants,
          Item: participantItem,
          ConditionExpression: 'attribute_not_exists(eventId) AND attribute_not_exists(userId)',
        })
      );
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new AppError(409, 'ALREADY_JOINED', 'You are already registered for this event.');
      }
      throw err;
    }

    return participantItem;
  }

  async function listParticipants(eventId) {
    const res = await docClient.send(
      new QueryCommand({
        TableName: tables.participants,
        KeyConditionExpression: 'eventId = :eventId',
        ExpressionAttributeValues: {
          ':eventId': eventId,
        },
      })
    );

    // Explicitly omit wishlist items so private wishlists are never exposed here.
    return (res.Items || []).map((p) => ({
      userId: p.userId,
      displayName: p.displayName,
      city: p.city || null,
      status: p.status,
      joinedAt: p.joinedAt,
      hasWishlist: Array.isArray(p.wishlist) && p.wishlist.length > 0,
    }));
  }

  async function listUserEvents(userId) {
    const [participantMemberships, organizedEvents] = await Promise.all([
      docClient.send(
        new QueryCommand({
          TableName: tables.participants,
          IndexName: 'UserEventsIndex',
          KeyConditionExpression: 'userId = :userId',
          ExpressionAttributeValues: { ':userId': userId },
        })
      ),
      docClient.send(
        new QueryCommand({
          TableName: tables.events,
          IndexName: 'OrganizerEventsIndex',
          KeyConditionExpression: 'organizerId = :organizerId',
          ExpressionAttributeValues: { ':organizerId': userId },
        })
      ),
    ]);

    const eventMap = new Map();
    const participationStatusMap = new Map();

    for (const p of participantMemberships.Items || []) {
      participationStatusMap.set(p.eventId, p.status);
    }

    for (const ev of organizedEvents.Items || []) {
      eventMap.set(ev.eventId, ev);
    }

    const missingEventIds = Array.from(participationStatusMap.keys()).filter((id) => !eventMap.has(id));
    if (missingEventIds.length > 0) {
      const fetched = await Promise.all(missingEventIds.map((id) => getEventById(id)));
      for (const ev of fetched) {
        if (ev) eventMap.set(ev.eventId, ev);
      }
    }

    return Array.from(eventMap.values())
      .map((ev) => ({
        ...ev,
        isOrganizer: ev.organizerId === userId,
        participantStatus: participationStatusMap.get(ev.eventId) || null,
      }))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async function listRestrictions(eventId) {
    const res = await docClient.send(
      new QueryCommand({
        TableName: tables.restrictions,
        KeyConditionExpression: 'eventId = :eventId',
        ExpressionAttributeValues: { ':eventId': eventId },
      })
    );
    return res.Items || [];
  }

  async function addRestrictions({ eventId, giverId, receiverId, bidirectional }) {
    const now = new Date().toISOString();
    const pairs = [{ giverId, receiverId }];
    if (bidirectional) {
      pairs.push({ giverId: receiverId, receiverId: giverId });
    }

    const items = pairs.map((pair) => ({
      eventId,
      restrictionId: `${pair.giverId}#${pair.receiverId}`,
      giverId: pair.giverId,
      receiverId: pair.receiverId,
      createdAt: now,
    }));

    try {
      await docClient.send(
        new TransactWriteCommand({
          TransactItems: items.map((item) => ({
            Put: {
              TableName: tables.restrictions,
              Item: item,
              ConditionExpression:
                'attribute_not_exists(eventId) AND attribute_not_exists(restrictionId)',
            },
          })),
        })
      );
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new AppError(
          409,
          'RESTRICTION_ALREADY_EXISTS',
          'One or more of the specified exclusion rules already exist.'
        );
      }
      throw err;
    }

    return items;
  }

  async function deleteRestriction(eventId, restrictionId) {
    try {
      await docClient.send(
        new DeleteCommand({
          TableName: tables.restrictions,
          Key: { eventId, restrictionId },
          ConditionExpression: 'attribute_exists(eventId) AND attribute_exists(restrictionId)',
        })
      );
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new AppError(404, 'RESTRICTION_NOT_FOUND', 'Exclusion rule not found.');
      }
      throw err;
    }
  }

  async function markEventCompleted(eventId) {
    const now = new Date().toISOString();
    try {
      const res = await docClient.send(
        new UpdateCommand({
          TableName: tables.events,
          Key: { eventId },
          UpdateExpression: 'SET #status = :completed, completedAt = :now, updatedAt = :now',
          ConditionExpression: 'attribute_exists(eventId) AND #status = :expectedStatus',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':completed': 'COMPLETED',
            ':now': now,
            ':expectedStatus': 'DRAWN',
          },
          ReturnValues: 'ALL_NEW',
        })
      );
      return res.Attributes;
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new AppError(
          409,
          'EVENT_CANNOT_COMPLETE',
          'Only a drawn event can be marked as completed.'
        );
      }
      throw err;
    }
  }

  async function updateWishlist(eventId, userId, items) {
    const now = new Date().toISOString();
    try {
      const res = await docClient.send(
        new UpdateCommand({
          TableName: tables.participants,
          Key: { eventId, userId },
          UpdateExpression: 'SET wishlist = :wishlist, wishlistUpdatedAt = :now',
          ConditionExpression: 'attribute_exists(eventId) AND attribute_exists(userId)',
          ExpressionAttributeValues: {
            ':wishlist': items,
            ':now': now,
          },
          ReturnValues: 'ALL_NEW',
        })
      );
      return res.Attributes;
    } catch (err) {
      if (isConditionalFailure(err)) {
        throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Participant record not found.');
      }
      throw err;
    }
  }

  async function addWishlistItem(eventId, userId, rawItem) {
    const participant = await getParticipant(eventId, userId);
    if (!participant) {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Participant record not found.');
    }

    const current = Array.isArray(participant.wishlist) ? participant.wishlist : [];
    if (current.length >= 20) {
      throw new AppError(400, 'WISHLIST_LIMIT', 'Wishlist can contain at most 20 items.');
    }

    if (rawItem.asin && current.some((item) => item.asin === rawItem.asin)) {
      throw new AppError(409, 'DUPLICATE_WISHLIST_ITEM', 'This product is already in your wishlist.');
    }

    const item = {
      ...rawItem,
      itemId: rawItem.itemId || crypto.randomUUID(),
      addedAt: rawItem.addedAt || new Date().toISOString(),
    };

    const nextItems = [...current, item];
    const updated = await updateWishlist(eventId, userId, nextItems);
    return { item, updated };
  }

  async function removeWishlistItem(eventId, userId, itemId) {
    const participant = await getParticipant(eventId, userId);
    if (!participant) {
      throw new AppError(404, 'PARTICIPANT_NOT_FOUND', 'Participant record not found.');
    }

    const current = Array.isArray(participant.wishlist) ? participant.wishlist : [];
    let removed = false;
    let nextItems = current.filter((item) => {
      if (item.itemId && item.itemId === itemId) {
        removed = true;
        return false;
      }
      return true;
    });

    if (!removed && /^idx-(\d+)$/.test(itemId)) {
      const idx = Number(itemId.slice(4));
      if (idx >= 0 && idx < current.length) {
        nextItems = current.filter((_, i) => i !== idx);
        removed = true;
      }
    }

    if (!removed) {
      throw new AppError(404, 'WISHLIST_ITEM_NOT_FOUND', 'Wishlist item not found.');
    }

    return updateWishlist(eventId, userId, nextItems);
  }

  return {
    getUserById,
    upsertUserProfile,
    getEventById,
    getEventByInviteCode,
    createEvent,
    getParticipant,
    joinEvent,
    listParticipants,
    listUserEvents,
    listRestrictions,
    addRestrictions,
    deleteRestriction,
    markEventCompleted,
    updateWishlist,
    addWishlistItem,
    removeWishlistItem,
  };
}

module.exports = {
  createSecretSantaRepo,
};
