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
  })
  .strict();

const createEventSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Event name must be at least 3 characters.')
      .max(100, 'Event name must be at most 100 characters.'),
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

module.exports = {
  updateProfileSchema,
  createEventSchema,
  joinInviteSchema,
  createRestrictionSchema,
};
