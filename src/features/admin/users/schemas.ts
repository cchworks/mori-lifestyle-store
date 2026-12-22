import { z } from "zod";

export const USER_ROLES = ["customer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const userListParamsSchema = z.object({
  q: z.string().trim().max(60).catch(""),
  role: z.union([z.enum(USER_ROLES), z.literal("")]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});
export type UserListParams = z.infer<typeof userListParamsSchema>;

export const userIdSchema = z.uuid();
export const setUserRoleSchema = z.object({ userId: z.uuid(), role: z.enum(USER_ROLES) });
