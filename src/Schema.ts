/**
 * Things 3 data schemas modeled from the SQLite database
 */
import { Schema } from "effect"

// ============================================================================
// Branded IDs
// ============================================================================

export const ThingsId = Schema.String.pipe(Schema.brand("ThingsId"))
export type ThingsId = typeof ThingsId.Type

// ============================================================================
// Enums
// ============================================================================

export const TaskType = Schema.Literal(0, 1, 2).annotations({
  description: "0 = todo, 1 = project, 2 = heading"
})
export type TaskType = typeof TaskType.Type

export const TaskStatus = Schema.Literal(0, 2, 3).annotations({
  description: "0 = open, 2 = cancelled, 3 = completed"
})
export type TaskStatus = typeof TaskStatus.Type

export const StartBucket = Schema.Literal(0, 1, 2).annotations({
  description: "0 = not started, 1 = today, 2 = someday"
})
export type StartBucket = typeof StartBucket.Type

// ============================================================================
// Area
// ============================================================================

export class Area extends Schema.Class<Area>("Area")({
  uuid: ThingsId,
  title: Schema.NullOr(Schema.String),
  visible: Schema.NullOr(Schema.Number),
  index: Schema.NullOr(Schema.Number)
}) {}

// ============================================================================
// Tag
// ============================================================================

export class Tag extends Schema.Class<Tag>("Tag")({
  uuid: ThingsId,
  title: Schema.NullOr(Schema.String),
  shortcut: Schema.NullOr(Schema.String),
  parent: Schema.NullOr(ThingsId),
  index: Schema.NullOr(Schema.Number)
}) {}

// ============================================================================
// Project (a TMTask with type = 1)
// ============================================================================

export class Project extends Schema.Class<Project>("Project")({
  uuid: ThingsId,
  title: Schema.NullOr(Schema.String),
  notes: Schema.NullOr(Schema.String),
  status: TaskStatus,
  trashed: Schema.Number,
  area: Schema.NullOr(ThingsId),
  index: Schema.NullOr(Schema.Number),
  startDate: Schema.NullOr(Schema.Number),
  deadline: Schema.NullOr(Schema.Number)
}) {}

// ============================================================================
// Heading (a TMTask with type = 2)
// ============================================================================

export class Heading extends Schema.Class<Heading>("Heading")({
  uuid: ThingsId,
  title: Schema.NullOr(Schema.String),
  project: Schema.NullOr(ThingsId),
  index: Schema.NullOr(Schema.Number)
}) {}

// ============================================================================
// Todo (a TMTask with type = 0)
// ============================================================================

export class Todo extends Schema.Class<Todo>("Todo")({
  uuid: ThingsId,
  title: Schema.NullOr(Schema.String),
  notes: Schema.NullOr(Schema.String),
  status: TaskStatus,
  trashed: Schema.Number,
  start: Schema.NullOr(Schema.Number),
  startDate: Schema.NullOr(Schema.Number),
  startBucket: Schema.NullOr(Schema.Number),
  deadline: Schema.NullOr(Schema.Number),
  area: Schema.NullOr(ThingsId),
  project: Schema.NullOr(ThingsId),
  heading: Schema.NullOr(ThingsId),
  index: Schema.NullOr(Schema.Number),
  todayIndex: Schema.NullOr(Schema.Number)
}) {}

// ============================================================================
// TaskTag (join table)
// ============================================================================

export class TaskTag extends Schema.Class<TaskTag>("TaskTag")({
  tasks: ThingsId,
  tags: ThingsId
}) {}

// ============================================================================
// AI Input/Output Schemas
// ============================================================================

/**
 * The structured output we expect from the AI when parsing a natural language todo
 */
export class ParsedTodo extends Schema.Class<ParsedTodo>("ParsedTodo")({
  /** The cleaned-up title for the todo */
  title: Schema.String,
  /** Optional notes/description to add */
  notes: Schema.optional(Schema.String),
  /** The name of the project to file under (if any) */
  projectName: Schema.optional(Schema.String),
  /** The name of the area to file under (if no project) */
  areaName: Schema.optional(Schema.String),
  /** Tag names to apply */
  tagNames: Schema.optional(Schema.Array(Schema.String)),
  /** Whether to add to Today */
  addToToday: Schema.optional(Schema.Boolean),
  /** Due date in YYYY-MM-DD format */
  deadline: Schema.optional(Schema.String),
  /** When to start in YYYY-MM-DD format */
  whenDate: Schema.optional(Schema.String)
}) {}

// ============================================================================
// Things URL Scheme JSON format
// ============================================================================

/**
 * A todo item for the Things URL scheme JSON format
 * @see https://culturedcode.com/things/support/articles/2803573/
 */
export class ThingsJsonTodo extends Schema.Class<ThingsJsonTodo>("ThingsJsonTodo")({
  type: Schema.Literal("to-do"),
  attributes: Schema.Struct({
    title: Schema.String,
    notes: Schema.optional(Schema.String),
    when: Schema.optional(Schema.String), // "today", "tomorrow", "evening", "anytime", "someday", or date string
    deadline: Schema.optional(Schema.String), // date string
    tags: Schema.optional(Schema.Array(Schema.String)),
    "list-id": Schema.optional(Schema.String), // project UUID
    "list": Schema.optional(Schema.String), // project name (creates if doesn't exist)
    "heading": Schema.optional(Schema.String), // heading name within project
  })
}) {}
