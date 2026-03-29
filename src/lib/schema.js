import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const instructorProfile = sqliteTable('instructor_profile', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().default('Instructor'),
  title: text('title'),
  bio: text('bio'),
  imageUrl: text('image_url'),
  email: text('email'),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

export const topics = sqliteTable('topics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  parentId: integer('parent_id').references(() => topics.id),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});

export const questions = sqliteTable('questions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),
  type: text('type').notNull(), // 'mcq' | 'subjective'
  content: text('content').notNull(),
  contentHash: text('content_hash'),
  solution: text('solution'),
  solutionImageUrl: text('solution_image_url'),
  imageUrl: text('image_url'),
  difficulty: text('difficulty'),
  source: text('source'),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now'))`),
});

export const questionTopics = sqliteTable('question_topics', {
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  topicId: integer('topic_id').notNull().references(() => topics.id, { onDelete: 'cascade' }),
});

export const reports = sqliteTable('reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  questionId: integer('question_id').notNull().references(() => questions.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'incorrect' | 'unclear' | 'formatting' | 'other'
  description: text('description'),
  status: text('status').notNull().default('pending'),
  createdAt: text('created_at').default(sql`(datetime('now'))`),
});
