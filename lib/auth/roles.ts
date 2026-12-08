export const ROLES = ["CUSTOMER", "OWNER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];
