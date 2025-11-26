/**
 * ThingsDB service - reads from the Things 3 SQLite database
 */
import { SqlClient, SqlError } from "@effect/sql"
import { SqliteClient } from "@effect/sql-sqlite-bun"
import { Context, Effect, Layer, Array as Arr, Option } from "effect"
import { Area, Heading, Project, Tag, ThingsId } from "./Schema.js"
import * as os from "node:os"
import * as path from "node:path"

// ============================================================================
// Database path
// ============================================================================

const THINGS_DB_PATH = path.join(
  os.homedir(),
  "Library/Group Containers/JLMPQHK86H.com.culturedcode.ThingsMac/ThingsData-XZG13/Things Database.thingsdatabase/main.sqlite"
)

// ============================================================================
// ThingsDB Service
// ============================================================================

export class ThingsDB extends Context.Tag("ThingsDB")<
  ThingsDB,
  {
    /** Get all areas */
    readonly getAreas: Effect.Effect<ReadonlyArray<Area>, SqlError.SqlError>
    /** Get all tags */
    readonly getTags: Effect.Effect<ReadonlyArray<Tag>, SqlError.SqlError>
    /** Get all active projects (not trashed, not completed) */
    readonly getProjects: Effect.Effect<ReadonlyArray<Project>, SqlError.SqlError>
    /** Get all headings for a project */
    readonly getHeadings: (projectId: string) => Effect.Effect<ReadonlyArray<Heading>, SqlError.SqlError>
    /** Get tags for a task */
    readonly getTagsForTask: (taskId: string) => Effect.Effect<ReadonlyArray<Tag>, SqlError.SqlError>
    /** Find a project by name (case-insensitive) */
    readonly findProjectByName: (name: string) => Effect.Effect<Option.Option<Project>, SqlError.SqlError>
    /** Find an area by name (case-insensitive) */
    readonly findAreaByName: (name: string) => Effect.Effect<Option.Option<Area>, SqlError.SqlError>
    /** Find a tag by name (case-insensitive) */
    readonly findTagByName: (name: string) => Effect.Effect<Option.Option<Tag>, SqlError.SqlError>
  }
>() {
  static layer = Layer.effect(
    ThingsDB,
    Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient

      const getAreas = Effect.gen(function* () {
        const rows = yield* sql`
          SELECT uuid, title, visible, "index"
          FROM TMArea
          ORDER BY "index"
        `
        return rows.map((row) => new Area({
          uuid: ThingsId.make(row.uuid as string),
          title: row.title as string | null,
          visible: row.visible as number | null,
          index: row.index as number | null
        }))
      })

      const getTags = Effect.gen(function* () {
        const rows = yield* sql`
          SELECT uuid, title, shortcut, parent, "index"
          FROM TMTag
          ORDER BY "index"
        `
        return rows.map((row) => new Tag({
          uuid: ThingsId.make(row.uuid as string),
          title: row.title as string | null,
          shortcut: row.shortcut as string | null,
          parent: row.parent ? ThingsId.make(row.parent as string) : null,
          index: row.index as number | null
        }))
      })

      const getProjects = Effect.gen(function* () {
        const rows = yield* sql`
          SELECT uuid, title, notes, status, trashed, area, "index", startDate, deadline
          FROM TMTask
          WHERE type = 1 AND trashed = 0 AND status = 0
          ORDER BY "index"
        `
        return rows.map((row) => new Project({
          uuid: ThingsId.make(row.uuid as string),
          title: row.title as string | null,
          notes: row.notes as string | null,
          status: row.status as 0 | 2 | 3,
          trashed: row.trashed as number,
          area: row.area ? ThingsId.make(row.area as string) : null,
          index: row.index as number | null,
          startDate: row.startDate as number | null,
          deadline: row.deadline as number | null
        }))
      })

      const getHeadings = (projectId: string) =>
        Effect.gen(function* () {
          const rows = yield* sql`
            SELECT uuid, title, project, "index"
            FROM TMTask
            WHERE type = 2 AND project = ${projectId}
            ORDER BY "index"
          `
          return rows.map((row) => new Heading({
            uuid: ThingsId.make(row.uuid as string),
            title: row.title as string | null,
            project: row.project ? ThingsId.make(row.project as string) : null,
            index: row.index as number | null
          }))
        })

      const getTagsForTask = (taskId: string) =>
        Effect.gen(function* () {
          const rows = yield* sql`
            SELECT t.uuid, t.title, t.shortcut, t.parent, t."index"
            FROM TMTag t
            JOIN TMTaskTag tt ON t.uuid = tt.tags
            WHERE tt.tasks = ${taskId}
            ORDER BY t."index"
          `
          return rows.map((row) => new Tag({
            uuid: ThingsId.make(row.uuid as string),
            title: row.title as string | null,
            shortcut: row.shortcut as string | null,
            parent: row.parent ? ThingsId.make(row.parent as string) : null,
            index: row.index as number | null
          }))
        })

      const findProjectByName = (name: string) =>
        Effect.gen(function* () {
          const projects = yield* getProjects
          return Arr.findFirst(projects, (p) => 
            p.title?.toLowerCase() === name.toLowerCase()
          )
        })

      const findAreaByName = (name: string) =>
        Effect.gen(function* () {
          const areas = yield* getAreas
          return Arr.findFirst(areas, (a) => 
            a.title?.toLowerCase() === name.toLowerCase()
          )
        })

      const findTagByName = (name: string) =>
        Effect.gen(function* () {
          const tags = yield* getTags
          return Arr.findFirst(tags, (t) => 
            t.title?.toLowerCase() === name.toLowerCase()
          )
        })

      return {
        getAreas,
        getTags,
        getProjects,
        getHeadings,
        getTagsForTask,
        findProjectByName,
        findAreaByName,
        findTagByName
      }
    })
  )

  /** Layer that provides both SqliteClient and ThingsDB */
  static live = Layer.provideMerge(
    ThingsDB.layer,
    SqliteClient.layer({ filename: THINGS_DB_PATH, readonly: true })
  )
}
