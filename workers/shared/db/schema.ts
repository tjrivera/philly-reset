import { sql } from 'drizzle-orm';
import { index, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const follows = sqliteTable(
  'follows',
  {
    userId: text('user_id').notNull(),
    orgId: text('org_id').notNull(),
    actions: text('actions'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.orgId] }),
    userIdx: index('idx_follows_user_id').on(table.userId),
  })
);

export const profiles = sqliteTable(
  'profiles',
  {
    userId: text('user_id').notNull(),
    profileJson: text('profile_json').notNull(),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId] }),
    userIdx: index('idx_profiles_user_id').on(table.userId),
  })
);

export const orgs = sqliteTable(
  'orgs',
  {
    id: text('id').notNull(),
    name: text('name').notNull(),
    mission: text('mission'),
    website: text('website'),
    issueTags: text('issue_tags'),
    source: text('source'),
    createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
    updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    nameIdx: index('idx_orgs_name').on(table.name),
  })
);
