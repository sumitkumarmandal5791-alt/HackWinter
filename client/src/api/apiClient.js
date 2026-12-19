import { fetchAuthSession } from 'aws-amplify/auth';
import { envStatus } from '../config/amplify';

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const isDevPreviewEnabled =
  import.meta.env.DEV && import.meta.env.VITE_DEV_PREVIEW === 'true';

async function getBearerToken() {
  const session = await fetchAuthSession();
  const idToken = session?.tokens?.idToken?.toString();
  if (!idToken) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  }
  return idToken;
}

async function request(path, { method = 'GET', body = undefined } = {}) {
  if (!envStatus.apiUrl) {
    throw new ApiError(
      500,
      'CLIENT_NOT_CONFIGURED',
      'Missing VITE_API_URL in client/.env. Deploy the SAM backend first.'
    );
  }

  const token = await getBearerToken();
  const baseUrl = envStatus.apiUrl.replace(/\/+$/, '');
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (res.status === 204) {
    return null;
  }

  const text = await res.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const errObj = payload?.error || {};
    throw new ApiError(
      res.status,
      errObj.code || 'REQUEST_FAILED',
      errObj.message || `Request failed with status ${res.status}.`,
      errObj.details || null
    );
  }

  return payload;
}

async function callDevOrLive(devMethod, devArgs, liveFn) {
  if (isDevPreviewEnabled) {
    const { previewApi } = await import('../dev/previewStore');
    return previewApi[devMethod](...devArgs);
  }
  return liveFn();
}

export const api = {
  getMe: () => callDevOrLive('getMe', [], () => request('/me')),
  updateMe: (data) =>
    callDevOrLive('updateMe', [data], () => request('/me', { method: 'PUT', body: data })),

  listEvents: () => callDevOrLive('listEvents', [], () => request('/events')),
  createEvent: (data) =>
    callDevOrLive('createEvent', [data], () => request('/events', { method: 'POST', body: data })),
  getEvent: (eventId) => callDevOrLive('getEvent', [eventId], () => request(`/events/${eventId}`)),
  deleteEvent: (eventId) =>
    callDevOrLive('deleteEvent', [eventId], () =>
      request(`/events/${encodeURIComponent(eventId)}`, { method: 'DELETE' })
    ),

  getInvite: (inviteCode) =>
    callDevOrLive('getInvite', [inviteCode], () =>
      request(`/invites/${encodeURIComponent(inviteCode)}`)
    ),
  joinInvite: (inviteCode, data) =>
    callDevOrLive('joinInvite', [inviteCode, data], () =>
      request(`/invites/${encodeURIComponent(inviteCode)}/join`, { method: 'POST', body: data })
    ),

  getMyWishlist: (eventId) =>
    callDevOrLive('getMyWishlist', [eventId], () => request(`/events/${eventId}/my-wishlist`)),
  updateMyWishlist: (eventId, items) =>
    callDevOrLive('updateMyWishlist', [eventId, items], () =>
      request(`/events/${eventId}/my-wishlist`, { method: 'PUT', body: { items } })
    ),
  addWishlistItem: (eventId, item) =>
    callDevOrLive('addWishlistItem', [eventId, item], () =>
      request(`/events/${eventId}/my-wishlist/items`, { method: 'POST', body: item })
    ),
  deleteWishlistItem: (eventId, itemId) =>
    callDevOrLive('deleteWishlistItem', [eventId, itemId], () =>
      request(`/events/${eventId}/my-wishlist/items/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      })
    ),

  searchProducts: (params = {}) =>
    callDevOrLive('searchProducts', [params], () => {
      const qs = new URLSearchParams();
      if (params.q) qs.set('q', params.q);
      if (params.category && params.category !== 'ALL') qs.set('category', params.category);
      if (params.minPrice !== undefined && params.minPrice !== '') {
        qs.set('minPrice', String(params.minPrice));
      }
      if (params.maxPrice !== undefined && params.maxPrice !== '') {
        qs.set('maxPrice', String(params.maxPrice));
      }
      if (params.page) qs.set('page', String(params.page));
      const query = qs.toString();
      return request(`/products/search${query ? `?${query}` : ''}`);
    }),

  listRestrictions: (eventId) =>
    callDevOrLive('listRestrictions', [eventId], () => request(`/events/${eventId}/restrictions`)),
  createRestriction: (eventId, data) =>
    callDevOrLive('createRestriction', [eventId, data], () =>
      request(`/events/${eventId}/restrictions`, { method: 'POST', body: data })
    ),
  deleteRestriction: (eventId, restrictionId) =>
    callDevOrLive('deleteRestriction', [eventId, restrictionId], () =>
      request(`/events/${eventId}/restrictions/${encodeURIComponent(restrictionId)}`, {
        method: 'DELETE',
      })
    ),

  runDraw: (eventId) =>
    callDevOrLive('runDraw', [eventId], () =>
      request(`/events/${eventId}/draw`, { method: 'POST' })
    ),
  completeEvent: (eventId) =>
    callDevOrLive('completeEvent', [eventId], () =>
      request(`/events/${eventId}/complete`, { method: 'POST' })
    ),
  getMyMatch: (eventId) =>
    callDevOrLive('getMyMatch', [eventId], () => request(`/events/${eventId}/my-match`)),

  leaveEvent: (eventId, confirmRedraw = false) =>
    callDevOrLive('leaveEvent', [eventId, confirmRedraw], () =>
      request(`/events/${eventId}/leave`, { method: 'POST', body: { confirmRedraw } })
    ),
  removeParticipant: (eventId, userId, confirmRedraw = false) =>
    callDevOrLive('removeParticipant', [eventId, userId, confirmRedraw], () =>
      request(`/events/${eventId}/participants/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        body: { confirmRedraw },
      })
    ),
};
