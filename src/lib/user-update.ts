import { z } from 'zod'

export const userUpdateSchema = z.object({
  name: z.string().max(100),
  username: z.string().min(3).max(50),
  email: z.string().email().max(254),
  phone: z.string().max(50),
  job_title: z.string().max(100),
  bio: z.string().max(500),
  age: z.number().int().positive().nullable(),
  add_role_ids: z.array(z.number().int().positive()),
  remove_role_ids: z.array(z.number().int().positive()),
})

export const userUpdateFormSchema = userUpdateSchema
  .extend({
    role_ids: z
      .array(z.number().int().positive())
      .min(1, 'Keep at least one role assigned.'),
  })
  .transform(({ role_ids: _roleIds, ...update }) => update)

export type UserUpdateInput = z.infer<typeof userUpdateSchema>
