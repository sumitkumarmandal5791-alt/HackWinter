'use strict';

const { z } = require('zod');

const isoDateString = z
  .string()
  .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid ISO-8601 date string.' });

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(80, 'Name must be at most 80 characters.'),
    city: z
      .string()
      .trim()
      .min(1, 'City cannot be empty.')
      .max(80, 'City must be at most 80 characters.')
      .optional(),
    address: z
      .string()
      .trim()
      .min(1, 'Address cannot be empty.')
      .max(240, 'Address must be at most 240 characters.')
      .optional(),
  })
  .strict();

const createEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Event name must be at least 3 characters.')
      .max(100, 'Event name must be at most 100 characters.'),
    description: z
      .string()
      .trim()
      .max(500, 'Description must be at most 500 characters.')
      .optional(),
    budget: z
      .number({ invalid_type_error: 'Budget must be a number.' })
      .positive('Budget must be greater than 0.')
      .max(1000000, 'Budget exceeds maximum allowed limit.'),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter uppercase ISO code (e.g. INR, USD).')
      .default('INR'),
    registrationDeadline: isoDateString.optional(),
    exchangeDate: isoDateString.optional(),
    organizerParticipates: z.boolean().default(true),
    organizerDisplayName: z.string().trim().min(1).max(80).optional(),
    organizerCity: z.string().trim().min(1).max(80).optional(),
    organizerAddress: z.string().trim().min(1).max(240).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.registrationDeadline && data.exchangeDate) {
      if (Date.parse(data.exchangeDate) < Date.parse(data.registrationDeadline)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['exchangeDate'],
          message: 'Exchange date must be on or after the registration deadline.',
        });
      }
    }
  });

const joinInviteSchema = z
  .object({
    displayName: z.string().trim().min(1, 'Display name cannot be empty.').max(80).optional(),
    city: z.string().trim().min(1, 'City cannot be empty.').max(80).optional(),
    address: z.string().trim().min(1, 'Address cannot be empty.').max(240).optional(),
  })
  .strict();

const createRestrictionSchema = z
  .object({
    giverId: z.string().trim().min(1, 'giverId is required.'),
    receiverId: z.string().trim().min(1, 'receiverId is required.'),
    bidirectional: z.boolean().default(true),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.giverId === data.receiverId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['receiverId'],
        message: 'Self-exclusion is implicit and does not need to be added.',
      });
    }
  });

const wishlistItemSchema = z
  .object({
    itemId: z.string().trim().min(1).max(80).optional(),
    title: z
      .string()
      .trim()
      .min(1, 'Item title is required.')
      .max(200, 'Item title must be at most 200 characters.'),
    note: z.string().trim().max(300, 'Note must be at most 300 characters.').optional(),
    priceHint: z
      .number({ invalid_type_error: 'Price hint must be a number.' })
      .nonnegative('Price hint cannot be negative.')
      .max(1000000)
      .optional(),
    url: z
      .string()
      .trim()
      .url('Must be a valid URL.')
      .refine((val) => /^https?:\/\//i.test(val), {
        message: 'URL must start with http:// or https://',
      })
      .optional(),
    asin: z.string().trim().min(1).max(32).optional(),
    imageUrl: z
      .string()
      .trim()
      .url('Image URL must be valid.')
      .refine((val) => /^https?:\/\//i.test(val), {
        message: 'Image URL must start with http:// or https://',
      })
      .optional(),
    price: z.number().nonnegative().max(1000000).optional(),
    currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
    priceDisplay: z.string().trim().max(40).optional(),
    rating: z.number().min(0).max(5).optional(),
    ratingCount: z.number().int().nonnegative().optional(),
    category: z.string().trim().max(60).optional(),
    source: z.enum(['MANUAL', 'AMAZON_CREATORS', 'AMAZON_URL']).optional(),
    addedAt: isoDateString.optional(),
  })
  .strict();

const updateWishlistSchema = z
  .object({
    items: z.array(wishlistItemSchema).max(20, 'Wishlist can contain at most 20 items.'),
  })
  .strict();

const addWishlistItemSchema = wishlistItemSchema;

const dropoutSchema = z
  .object({
    confirmRedraw: z.boolean().default(false),
  })
  .strict();

module.exports = {
  updateProfileSchema,
  createEventSchema,
  joinInviteSchema,
  createRestrictionSchema,
  wishlistItemSchema,
  addWishlistItemSchema,
  updateWishlistSchema,
  dropoutSchema,
};
