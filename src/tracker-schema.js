import { z } from 'zod';

const dailyEntry = z.object({
  studyMinutes: z.number().nonnegative(),
  topicsChecked: z.number().int().nonnegative(),
}).strict();

export const trackerSchema = z.object({
  schemaVersion: z.literal(1),
  isDark: z.boolean(),
  proteinTarget: z.number().nonnegative(),
  studyGoalMinutes: z.number().nonnegative(),
  proteinLogs: z.array(z.object({
    id: z.string().min(1).max(200),
    name: z.string().min(1).max(500),
    protein: z.number().nonnegative(),
    calories: z.number().nonnegative(),
    timestamp: z.number().nonnegative(),
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).strict()).max(10000),
  checklist: z.array(z.object({
    id: z.string().min(1).max(200),
    category: z.string().min(1).max(200),
    title: z.string().min(1).max(1000),
    completed: z.boolean(),
  }).strict()).max(5000),
  quickNotes: z.string().max(100000),
  heightCm: z.string().max(100),
  weightKg: z.string().max(100),
  dailyStudy: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), dailyEntry),
  timerPresetId: z.enum(['focus-25', 'deep-45', 'break-5']),
  selectedTopic: z.enum(['Core Java', 'Automation Frameworks', 'DSA & Coding', 'SQL & Databases', 'System Design & AI Testing']),
}).strict();

export const saveRequestSchema = z.object({
  version: z.number().int().nonnegative(),
  data: trackerSchema,
}).strict();
