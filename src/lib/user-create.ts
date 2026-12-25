import { z } from 'zod'

export const userCreateSchema = z.object({
  name: z.string().trim().max(100).optional(),
  username: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(254),
  bio: z.string().max(500).optional().default(''),
  phone: z
    .string()
    .trim()
    .transform((phone) => phone.replace(/[\s()-]/g, ''))
    .pipe(
      z
        .string()
        .min(1)
        .regex(/^(?:08[1-9][0-9]{7,10}|\+?628[1-9][0-9]{7,10})$/, {
          message: 'Enter a valid Indonesian mobile number (08… or +62…).',
        }),
    ),
  job_title: z.string().max(100).optional().default(''),
  role_ids: z.array(z.number().int().positive()).min(1),
})

export type UserCreateInput = z.infer<typeof userCreateSchema>
