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
 * The structured output we expect from the AI when parsing a natural language todo.
 * Uses NullOr for optional fields because OpenAI's structured output API requires
 * all properties to be in the `required` array with nullable types.
 */
export class ParsedTodo extends Schema.Class<ParsedTodo>("ParsedTodo")({
  title: Schema.propertySignature(Schema.String).annotations({
    description: "The cleaned-up title for the todo"
  }),
  notes: Schema.propertySignature(Schema.NullOr(Schema.String)).annotations({
    description: "Optional notes/description to add"
  }),
  listId: Schema.propertySignature(Schema.NullOr(Schema.String)).annotations({
    description: "The UUID of the project or area to file under. Use a project ID if one matches, otherwise use an area ID."
  }),
  tagNames: Schema.propertySignature(Schema.NullOr(Schema.Array(Schema.String))).annotations({
    description: "Tag names to apply"
  }),
  addToToday: Schema.propertySignature(Schema.NullOr(Schema.Boolean)).annotations({
    description: "Whether to add to Today"
  }),
  deadline: Schema.propertySignature(Schema.NullOr(Schema.String)).annotations({
    description: "Due date in YYYY-MM-DD format"
  }),
  whenDate: Schema.propertySignature(Schema.NullOr(Schema.String)).annotations({
    description: "When to start in YYYY-MM-DD format"
  })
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
    "list-id": Schema.optional(Schema.String), // project or area UUID (takes precedence over list)
    "list": Schema.optional(Schema.String), // project or area name (creates if doesn't exist)
    "heading": Schema.optional(Schema.String), // heading name within project
    "heading-id": Schema.optional(Schema.String), // heading UUID within project
  })
}) {}
