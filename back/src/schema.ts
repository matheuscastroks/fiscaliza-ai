import { RIO_MUNICIPALITY_ID } from './constants.js';
import {
  pgTable,
  text,
  timestamp,
  jsonb,
  primaryKey,
  integer,
  doublePrecision,
  date,
  boolean,
} from 'drizzle-orm/pg-core';
export * from './territorial-schema.js';
import type {
  SessionUser,
} from '../../shared/contracts.js';
export const municipalities = pgTable('municipalities', {
  id: text('id').primaryKey(),
  data: jsonb('data')
    .$type<import('../../shared/contracts.js').Municipality>()
    .notNull(),
  geometry: jsonb('geometry')
    .$type<import('./municipality.js').Geometry>()
    .notNull(),
});
export const postalCodes = pgTable('postal_codes', {
  postalCode: text('postal_code').primaryKey(),
  data: jsonb('data')
    .$type<import('../../shared/contracts.js').PostalCodeLookup>()
    .notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  avatar: text('avatar'),
  email: text('email').notNull().unique(),
  role: text('role').$type<SessionUser['role']>().notNull(),
  municipalityId: text('municipality_id').references(() => municipalities.id),
  postalCode: text('postal_code'),
  neighborhood: text('neighborhood'),
  passwordHash: text('password_hash').notNull(),
});
export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
export const attachments = pgTable('attachments', {
  id: text('id').primaryKey(),
  mime: text('mime').notNull(),
  municipalityId: text('municipality_id')
    .notNull()
    .references(() => municipalities.id),
  ownerId: text('owner_id')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const officialCalls = pgTable('official_calls', {
  id: text('id').primaryKey(),
  externalId: text('external_id').notNull().unique(),
  source: text('source').notNull().default('rio1746'),
  municipalityId: text('municipality_id').notNull().default(RIO_MUNICIPALITY_ID),
  serviceCategory: text('service_category'),
  serviceType: text('service_type').notNull(),
  serviceSubtype: text('service_subtype').notNull(),
  organizationName: text('organization_name'),
  officialStatus: text('official_status'),
  officialSituation: text('official_situation'),
  officialSituationType: text('official_situation_type'),
  statusJustification: text('status_justification'),
  openedAt: timestamp('opened_at', { withTimezone: true }).notNull(),
  closedAt: timestamp('closed_at', { withTimezone: true }),
  targetDate: timestamp('target_date', { withTimezone: true }),
  diagnosisTargetDate: timestamp('diagnosis_target_date', {
    withTimezone: true,
  }),
  diagnosedAt: timestamp('diagnosed_at', { withTimezone: true }),
  viaOmbudsman: boolean('via_ombudsman'),
  sourceUpdatedAt: timestamp('source_updated_at', { withTimezone: true }),
  withinDeadline: text('within_deadline'),
  timeRemaining: integer('time_remaining'),
  timeUnit: text('time_unit'),
  deadlineType: text('deadline_type'),
  complaintsCount: integer('complaints_count'),
  streetName: text('street_name'),
  neighborhoodId: text('neighborhood_id'),
  neighborhoodName: text('neighborhood_name'),
  subprefecture: text('subprefecture'),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  sourcePartitionDate: date('source_partition_date'),
  lastTrackedCheckAt: timestamp('last_tracked_check_at', { withTimezone: true }),
  importedAt: timestamp('imported_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const syncCheckpoints = pgTable('sync_checkpoints', {
  id: text('id').primaryKey(),
  lastPartition: text('last_partition'),
  recordsImported: integer('records_imported').notNull().default(0),
  recordsUpdated: integer('records_updated').notNull().default(0),
  status: text('status').notNull().default('idle'),
  lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
  errorMessage: text('error_message'),
});

export const sourceSyncRuns = pgTable('source_sync_runs', {
  id: text('id').primaryKey(),
  sourceId: text('source_id').notNull(),
  status: text('status')
    .$type<import('../../shared/contracts.js').SyncRunSummary['status']>()
    .notNull(),
  coverage: text('coverage')
    .$type<import('../../shared/contracts.js').SyncCoverage>()
    .notNull(),
  requestedStart: date('requested_start'),
  requestedEnd: date('requested_end'),
  startedAt: timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  receivedCount: integer('received_count').notNull().default(0),
  importedCount: integer('imported_count').notNull().default(0),
  updatedCount: integer('updated_count').notNull().default(0),
  rejectedCount: integer('rejected_count').notNull().default(0),
  details: jsonb('details').notNull().default({}),
});

export const userPushTokens = pgTable('user_push_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  pushToken: text('push_token').notNull().unique(),
  platform: text('platform').notNull(),
  neighborhoodDigestUntil: timestamp('neighborhood_digest_until', { withTimezone: true }),
  municipalityId: text('municipality_id')
    .notNull()
    .references(() => municipalities.id),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const callNotificationFollowers = pgTable(
  'call_notification_followers',
  {
    id: text('id').primaryKey(),
    callId: text('call_id')
      .notNull()
      .references(() => officialCalls.id, { onDelete: 'cascade' }),
    pushToken: text('push_token')
      .notNull()
      .references(() => userPushTokens.pushToken, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
    lastNotifiedStatus: text('last_notified_status'),
    lastNotifiedClosed: boolean('last_notified_closed').notNull().default(false),
    lastNotificationAttemptAt: timestamp('last_notification_attempt_at', { withTimezone: true }),
    deadlineNotified: text('deadline_notified').$type<'soon' | 'due'>(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

export const notificationPreferences = pgTable(
  'notification_preferences',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    municipalityId: text('municipality_id')
      .notNull()
      .references(() => municipalities.id),
    savedCalls: text('saved_calls')
      .$type<import('../../shared/contracts.js').SavedCallsAlert>()
      .notNull()
      .default('all'),
    deadline: boolean('deadline').notNull().default(false),
    neighborhoodDigest: boolean('neighborhood_digest').notNull().default(false),
    neighborhoodDigestUntil: timestamp('neighborhood_digest_until', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.municipalityId] })],
);

export const savedCalls = pgTable(
  'saved_calls',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    callId: text('call_id')
      .notNull()
      .references(() => officialCalls.id, { onDelete: 'cascade' }),
    savedAt: timestamp('saved_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.callId] })],
);
