import "server-only";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const accountStatus = pgEnum("account_status", ["ACTIVE", "SUSPENDED"]);
export const role = pgEnum("role", ["USER", "ADMIN", "SUPERADMIN"]);
const instant = (name: string) => timestamp(name, { withTimezone: true });

export const user = pgTable(
  "auth_user",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    status: accountStatus("status").notNull().default("ACTIVE"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("normalized_email", sql`${t.email} = lower(btrim(${t.email}))`),
  ],
);
export const session = pgTable(
  "auth_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: instant("expires_at").notNull(),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    mfaVerifiedAt: instant("mfa_verified_at"),
  },
  (t) => [
    index("session_user_idx").on(t.userId),
    index("session_expiry_idx").on(t.expiresAt),
  ],
);
export const account = pgTable(
  "auth_account",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: instant("access_token_expires_at"),
    refreshTokenExpiresAt: instant("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("account_user_idx").on(t.userId),
    uniqueIndex("account_provider_unique").on(t.providerId, t.accountId),
  ],
);
export const verification = pgTable(
  "auth_verification",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    identifier: text("identifier").notNull().unique(),
    value: text("value").notNull(),
    expiresAt: instant("expires_at").notNull(),
    createdAt: instant("created_at").notNull().defaultNow(),
    updatedAt: instant("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_expiry_idx").on(t.expiresAt)],
);
export const twoFactor = pgTable("auth_two_factor", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" })
    .unique(),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").notNull().default(false),
  failedVerificationCount: integer("failed_verification_count")
    .notNull()
    .default(0),
  lockedUntil: instant("locked_until"),
});
export const userRole = pgTable(
  "user_role",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    role: role("role").notNull(),
    grantedAt: instant("granted_at").notNull().defaultNow(),
    grantedBy: uuid("granted_by").references(() => user.id, {
      onDelete: "restrict",
    }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.role] }),
    index("role_granter_idx").on(t.grantedBy),
  ],
);
export const rateLimit = pgTable(
  "auth_rate_limit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(),
    count: integer("count").notNull(),
    lastRequest: bigint("last_request", { mode: "number" }).notNull(),
  },
  (t) => [
    index("rate_limit_time_idx").on(t.lastRequest),
    check("rate_limit_positive", sql`${t.count} > 0`),
  ],
);
export const securityAudit = pgTable(
  "security_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    operation: text("operation", {
      enum: [
        "sessions.revoked",
        "account.suspended",
        "password.changed",
        "password.reset",
        "mfa.disabled",
      ],
    }).notNull(),
    requestId: uuid("request_id").notNull(),
    createdAt: instant("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("audit_actor_idx").on(t.actorId),
    index("audit_subject_idx").on(t.subjectId),
    check(
      "audit_operation",
      sql`${t.operation} in ('sessions.revoked', 'account.suspended', 'password.changed', 'password.reset', 'mfa.disabled')`,
    ),
  ],
);
