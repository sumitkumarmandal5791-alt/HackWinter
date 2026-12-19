/**
 * STRICTLY DEV-ONLY preview adapter.
 * Dynamically imported ONLY when `import.meta.env.DEV && import.meta.env.VITE_DEV_PREVIEW === 'true'`.
 * Vite strips this module completely from production (`vite build`) bundles.
 */

const STORAGE_KEY = 'secret_santa_dev_preview_v1';

const PREVIEW_USER = {
  userId: 'dev-user-organizer',
  email: 'preview@local.dev',
  name: 'Preview Organizer',
  city: 'Pune',
};

function loadState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    user: { ...PREVIEW_USER },
    events: [],
    participants: {},
    restrictions: {},
    assignments: {},
  };
}

function saveState(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function makeError(status, code, message, details = null) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  err.details = details;
  return err;
}

export function getPreviewUser() {
  return loadState().user;
}

export function seedSamplePreviewEvent() {
  const state = loadState();
  const eventId = `preview-ev-${Date.now()}`;
  const inviteCode = 'DEMO2026';
  const now = new Date().toISOString();

  state.events.push({
    eventId,
    name: 'Winter Demo Exchange',
    description: 'Local preview event for testing wishlists, exclusions, draw, and reveal.',
    organizerId: state.user.userId,
    budget: 500,
    currency: 'INR',
    status: 'OPEN',
    inviteCode,
    drawVersion: 0,
    createdAt: now,
  });

  state.participants[eventId] = [
    {
      eventId,
      userId: state.user.userId,
      displayName: state.user.name,
      city: state.user.city || 'Pune',
      status: 'ACTIVE',
      wishlist: [{ title: 'Hardcover Sci-Fi Novel', priceHint: 450 }],
      joinedAt: now,
    },
    {
      eventId,
      userId: 'dev-user-2',
      displayName: 'Ananya',
      city: 'Bengaluru',
      status: 'ACTIVE',
      wishlist: [
        { title: 'Pour-Over Coffee Dripper', note: 'Ceramic preferred', priceHint: 480 },
      ],
      joinedAt: now,
    },
    {
      eventId,
      userId: 'dev-user-3',
      displayName: 'Rohan',
      city: 'Mumbai',
      status: 'ACTIVE',
      wishlist: [{ title: 'Desk Plant Pot', priceHint: 350 }],
      joinedAt: now,
    },
  ];
  state.restrictions[eventId] = [];
  saveState(state);
  return eventId;
}

export function clearPreviewData() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export const previewApi = {
  async getMe() {
    return { user: loadState().user };
  },

  async updateMe(data) {
    const state = loadState();
    state.user = { ...state.user, ...data };
    saveState(state);
    return { user: state.user };
  },

  async listEvents() {
    const state = loadState();
    const uid = state.user.userId;
    const list = state.events.map((ev) => {
      const members = state.participants[ev.eventId] || [];
      const me = members.find((p) => p.userId === uid);
      return {
        ...ev,
        isOrganizer: ev.organizerId === uid,
        participantStatus: me ? me.status : null,
      };
    });
    return { events: list };
  },

  async createEvent(data) {
    const state = loadState();
    const now = new Date().toISOString();
    const eventId = `preview-${Date.now()}`;
    const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    const event = {
      eventId,
      name: data.name,
      ...(data.description ? { description: data.description } : {}),
      organizerId: state.user.userId,
      budget: data.budget,
      currency: data.currency || 'INR',
      ...(data.registrationDeadline ? { registrationDeadline: data.registrationDeadline } : {}),
      ...(data.exchangeDate ? { exchangeDate: data.exchangeDate } : {}),
      status: 'OPEN',
      inviteCode,
      drawVersion: 0,
      createdAt: now,
    };
    state.events.unshift(event);
    state.participants[eventId] = data.organizerParticipates
      ? [
          {
            eventId,
            userId: state.user.userId,
            displayName: state.user.name,
            city: state.user.city,
            status: 'ACTIVE',
            wishlist: [],
            joinedAt: now,
          },
        ]
      : [];
    state.restrictions[eventId] = [];
    saveState(state);
    return { event };
  },

  async deleteEvent(eventId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    if (!ev) throw makeError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if (ev.organizerId !== state.user.userId) {
      throw makeError(403, 'FORBIDDEN', 'Only the event organizer can delete this event.');
    }
    state.events = state.events.filter((e) => e.eventId !== eventId);
    delete state.participants[eventId];
    delete state.restrictions[eventId];
    delete state.assignments[eventId];
    saveState(state);
    return { deleted: true, eventId };
  },

  async getEvent(eventId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    if (!ev) throw makeError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    const members = state.participants[eventId] || [];
    const me = members.find((p) => p.userId === state.user.userId);
    return {
      event: ev,
      isOrganizer: ev.organizerId === state.user.userId,
      myParticipation: me
        ? {
            status: me.status,
            displayName: me.displayName,
            city: me.city || null,
            hasWishlist: (me.wishlist || []).length > 0,
          }
        : null,
      participants: members.map((p) => ({
        userId: p.userId,
        displayName: p.displayName,
        city: p.city || null,
        status: p.status,
        joinedAt: p.joinedAt,
        hasWishlist: (p.wishlist || []).length > 0,
      })),
    };
  },

  async getInvite(inviteCode) {
    const state = loadState();
    const ev = state.events.find((e) => e.inviteCode === inviteCode);
    if (!ev) throw makeError(404, 'INVITE_NOT_FOUND', 'Invalid or expired invitation link.');
    const members = state.participants[ev.eventId] || [];
    return {
      event: ev,
      alreadyJoined: members.some((p) => p.userId === state.user.userId),
      isOrganizer: ev.organizerId === state.user.userId,
    };
  },

  async joinInvite(inviteCode, data) {
    const state = loadState();
    const ev = state.events.find((e) => e.inviteCode === inviteCode);
    if (!ev) throw makeError(404, 'INVITE_NOT_FOUND', 'Invalid or expired invitation link.');
    if (ev.status !== 'OPEN') throw makeError(409, 'EVENT_NOT_OPEN', 'Event is not open.');
    const members = state.participants[ev.eventId] || [];
    if (members.some((p) => p.userId === state.user.userId)) {
      throw makeError(409, 'ALREADY_JOINED', 'Already joined this event.');
    }
    const participant = {
      eventId: ev.eventId,
      userId: state.user.userId,
      displayName: data.displayName || state.user.name,
      city: data.city || state.user.city,
      status: 'ACTIVE',
      wishlist: [],
      joinedAt: new Date().toISOString(),
    };
    members.push(participant);
    state.participants[ev.eventId] = members;
    saveState(state);
    return { participant };
  },

  async getMyWishlist(eventId) {
    const state = loadState();
    const me = (state.participants[eventId] || []).find((p) => p.userId === state.user.userId);
    return { items: me?.wishlist || [] };
  },

  async updateMyWishlist(eventId, items) {
    const state = loadState();
    const me = (state.participants[eventId] || []).find((p) => p.userId === state.user.userId);
    if (!me) throw makeError(403, 'FORBIDDEN', 'Not a participant.');
    me.wishlist = items;
    saveState(state);
    return { items: me.wishlist };
  },

  async listRestrictions(eventId) {
    return { restrictions: loadState().restrictions[eventId] || [] };
  },

  async createRestriction(eventId, { giverId, receiverId, bidirectional }) {
    const state = loadState();
    const rules = state.restrictions[eventId] || [];
    const toAdd = [{ giverId, receiverId }];
    if (bidirectional) toAdd.push({ giverId: receiverId, receiverId: giverId });
    for (const pair of toAdd) {
      const id = `${pair.giverId}#${pair.receiverId}`;
      if (rules.some((r) => r.restrictionId === id)) {
        throw makeError(409, 'RESTRICTION_ALREADY_EXISTS', 'Exclusion rule already exists.');
      }
      rules.push({ eventId, restrictionId: id, ...pair });
    }
    state.restrictions[eventId] = rules;
    saveState(state);
    return { restrictions: rules };
  },

  async deleteRestriction(eventId, restrictionId) {
    const state = loadState();
    state.restrictions[eventId] = (state.restrictions[eventId] || []).filter(
      (r) => r.restrictionId !== restrictionId
    );
    saveState(state);
  },

  async runDraw(eventId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    if (!ev) throw makeError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    const active = (state.participants[eventId] || []).filter((p) => p.status === 'ACTIVE');
    if (active.length < 3) {
      throw makeError(400, 'INSUFFICIENT_PARTICIPANTS', 'At least 3 active participants are required.');
    }
    const rules = new Set(
      (state.restrictions[eventId] || []).map((r) => `${r.giverId}#${r.receiverId}`)
    );

    // Simple shuffle/cycle finder for DEV preview
    const ids = active.map((p) => p.userId);
    let cycle = null;
    for (let attempt = 0; attempt < 200; attempt++) {
      const copy = [...ids].sort(() => Math.random() - 0.5);
      const ok = copy.every((g, i) => !rules.has(`${g}#${copy[(i + 1) % copy.length]}`));
      if (ok) {
        cycle = copy;
        break;
      }
    }
    if (!cycle) {
      throw makeError(422, 'IMPOSSIBLE_CONSTRAINTS', 'No valid Secret Santa cycle satisfies all rules.');
    }

    const map = {};
    cycle.forEach((g, i) => {
      map[g] = cycle[(i + 1) % cycle.length];
    });
    state.assignments[eventId] = map;
    ev.status = 'DRAWN';
    saveState(state);
    return { status: 'DRAWN', participantCount: ids.length };
  },

  async completeEvent(eventId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    if (!ev) throw makeError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if (ev.status !== 'DRAWN') {
      throw makeError(409, 'EVENT_CANNOT_COMPLETE', 'Only a drawn event can be completed.');
    }
    ev.status = 'COMPLETED';
    ev.completedAt = new Date().toISOString();
    saveState(state);
    return { event: ev };
  },

  async getMyMatch(eventId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    if (!ev) throw makeError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    if (ev.status === 'OPEN') throw makeError(409, 'DRAW_NOT_READY', 'Draw has not run yet.');
    const receiverId = state.assignments[eventId]?.[state.user.userId];
    if (!receiverId) throw makeError(404, 'ASSIGNMENT_NOT_FOUND', 'No match found.');
    const recipient = (state.participants[eventId] || []).find((p) => p.userId === receiverId);
    return {
      event: ev,
      recipient: {
        userId: recipient.userId,
        displayName: recipient.displayName,
        city: recipient.city || null,
        wishlist: recipient.wishlist || [],
      },
    };
  },

  async leaveEvent(eventId) {
    const state = loadState();
    return this.removeParticipant(eventId, state.user.userId);
  },

  async removeParticipant(eventId, userId) {
    const state = loadState();
    const ev = state.events.find((e) => e.eventId === eventId);
    const members = state.participants[eventId] || [];
    const target = members.find((p) => p.userId === userId);
    if (!target) throw makeError(404, 'PARTICIPANT_NOT_FOUND', 'Participant not found.');
    target.status = 'DROPPED';

    const remaining = members.filter((p) => p.status === 'ACTIVE');
    if (ev.status === 'DRAWN') {
      if (remaining.length < 3) {
        ev.status = 'OPEN';
        delete state.assignments[eventId];
        saveState(state);
        return { action: 'CANCEL_DRAW', strategy: 'CANCEL_DRAW', newEventStatus: 'OPEN' };
      }
      const map = state.assignments[eventId] || {};
      const pred = Object.keys(map).find((g) => map[g] === userId);
      const succ = map[userId];
      if (pred && succ && pred !== succ) {
        map[pred] = succ;
        delete map[userId];
      }
      ev.lastRematchedAt = new Date().toISOString();
      saveState(state);
      return { action: 'SPLICE', strategy: 'DIRECT_SPLICE', newEventStatus: 'DRAWN' };
    }

    saveState(state);
    return { action: 'LEFT_OPEN_EVENT', strategy: 'PRE_DRAW_DROP', newEventStatus: 'OPEN' };
  },

  async searchProducts() {
    return {
      configured: false,
      available: false,
      reason: 'AMAZON_CREATORS_NOT_CONFIGURED',
      message:
        'Amazon Creators API is unavailable in local dev preview. Paste an Amazon product link below to add a gift manually.',
      products: [],
      fallbackEnabled: true,
    };
  },

  async addWishlistItem(eventId, rawItem) {
    const state = loadState();
    const list = state.participants[eventId] || [];
    const me = list.find((p) => p.userId === state.user.userId);
    if (!me) throw makeError(403, 'FORBIDDEN', 'Only active participants can update wishlist.');
    const current = Array.isArray(me.wishlist) ? me.wishlist : [];
    const item = {
      ...rawItem,
      itemId: rawItem.itemId || `dev-item-${Date.now()}`,
      addedAt: new Date().toISOString(),
    };
    me.wishlist = [...current, item];
    saveState(state);
    return { item, items: me.wishlist, updatedAt: item.addedAt };
  },

  async deleteWishlistItem(eventId, itemId) {
    const state = loadState();
    const list = state.participants[eventId] || [];
    const me = list.find((p) => p.userId === state.user.userId);
    if (!me) throw makeError(403, 'FORBIDDEN', 'Only active participants can update wishlist.');
    me.wishlist = (me.wishlist || []).filter((i) => i.itemId !== itemId);
    saveState(state);
    return { items: me.wishlist, updatedAt: new Date().toISOString() };
  },
};
