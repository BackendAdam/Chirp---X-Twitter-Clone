import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/),
  displayName: z.string().min(1).max(50),
});

export const completeProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/),
  displayName: z.string().min(1).max(50),
});

export const tweetSchema = z
  .object({
    content: z.string().max(280).optional(),
    mediaUrls: z.array(z.string().url()).max(4).optional(),
  })
  .refine((data) => (data.content && data.content.length > 0) || (data.mediaUrls && data.mediaUrls.length > 0), {
    message: "Tweet must have content or media",
  });

export const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(50),
  bio: z.string().max(160).optional(),
  location: z.string().max(30).optional(),
  website: z.string().max(100).url().optional().or(z.literal("")),
  birthDate: z.string().datetime().optional(),
});
