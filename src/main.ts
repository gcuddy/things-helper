/**
 * Things Helper CLI - Natural language todo management for Things 3
 */
import { Args, Command, Options } from "@effect/cli"
import { BunContext, BunRuntime } from "@effect/platform-bun"
import { FetchHttpClient } from "@effect/platform"
import { OpenAiClient, OpenAiLanguageModel } from "@effect/ai-openai"
import { Config, Console, Effect, Layer, Option } from "effect"
import { ThingsDB } from "./ThingsDB.js"
import { ThingsClient } from "./ThingsClient.js"
import { TodoParser } from "./TodoParser.js"

// ============================================================================
// CLI Commands
// ============================================================================

// --- add command ---
const taskText = Args.text({ name: "task" }).pipe(
  Args.withDescription("Natural language description of the task to add")
)

const dryRun = Options.boolean("dry-run").pipe(
  Options.withAlias("d"),
  Options.withDescription("Show what would be added without actually adding it")
)

const addCommand = Command.make("add", { taskText, dryRun }, ({ taskText, dryRun }) =>
  Effect.gen(function* () {
    const db = yield* ThingsDB
    const parser = yield* TodoParser
    const client = yield* ThingsClient

    // Get context from Things database
    yield* Console.log("Reading Things database...")
    const [projects, areas, tags] = yield* Effect.all([
      db.getProjects,
      db.getAreas,
      db.getTags
    ])

    yield* Console.log(`Found ${projects.length} projects, ${areas.length} areas, ${tags.length} tags`)

    // Parse the natural language input
    yield* Console.log(`\nParsing: "${taskText}"`)
    const parsed = yield* parser.parse(taskText, { projects, areas, tags })

    // Display what we parsed
    yield* Console.log("\n--- Parsed Todo ---")
    yield* Console.log(`Title: ${parsed.title}`)
    if (parsed.notes) yield* Console.log(`Notes: ${parsed.notes}`)
    if (parsed.projectName) yield* Console.log(`Project: ${parsed.projectName}`)
    if (parsed.areaName) yield* Console.log(`Area: ${parsed.areaName}`)
    if (parsed.tagNames && parsed.tagNames.length > 0) {
      yield* Console.log(`Tags: ${parsed.tagNames.join(", ")}`)
    }
    if (parsed.addToToday) yield* Console.log(`When: Today`)
    if (parsed.deadline) yield* Console.log(`Deadline: ${parsed.deadline}`)
    if (parsed.whenDate) yield* Console.log(`Start: ${parsed.whenDate}`)

    if (dryRun) {
      yield* Console.log("\n[Dry run - not adding to Things]")
    } else {
      // Add to Things
      yield* Console.log("\nAdding to Things...")
      yield* client.createTodo(parsed)
      yield* Console.log("Done!")
    }
  })
).pipe(Command.withDescription("Add a task to Things using natural language"))

// --- projects command ---
const projectsCommand = Command.make("projects", {}, () =>
  Effect.gen(function* () {
    const db = yield* ThingsDB

    const projects = yield* db.getProjects
    const areas = yield* db.getAreas

    yield* Console.log("Active Projects:\n")

    for (const project of projects) {
      const area = project.area 
        ? areas.find((a) => a.uuid === project.area)
        : undefined
      const areaStr = area?.title ? ` (${area.title})` : ""
      yield* Console.log(`  - ${project.title}${areaStr}`)
    }

    yield* Console.log(`\nTotal: ${projects.length} projects`)
  })
).pipe(Command.withDescription("List all active projects"))

// --- areas command ---
const areasCommand = Command.make("areas", {}, () =>
  Effect.gen(function* () {
    const db = yield* ThingsDB

    const areas = yield* db.getAreas

    yield* Console.log("Areas:\n")

    for (const area of areas) {
      yield* Console.log(`  - ${area.title}`)
    }

    yield* Console.log(`\nTotal: ${areas.length} areas`)
  })
).pipe(Command.withDescription("List all areas"))

// --- tags command ---
const tagsCommand = Command.make("tags", {}, () =>
  Effect.gen(function* () {
    const db = yield* ThingsDB

    const tags = yield* db.getTags

    yield* Console.log("Tags:\n")

    for (const tag of tags) {
      const shortcut = tag.shortcut ? ` [${tag.shortcut}]` : ""
      yield* Console.log(`  - ${tag.title}${shortcut}`)
    }

    yield* Console.log(`\nTotal: ${tags.length} tags`)
  })
).pipe(Command.withDescription("List all tags"))

// --- Main app command ---
const app = Command.make("things").pipe(
  Command.withDescription("Things Helper - Natural language todo management for Things 3"),
  Command.withSubcommands([addCommand, projectsCommand, areasCommand, tagsCommand])
)

// ============================================================================
// Layer setup
// ============================================================================

// OpenAI client layer
const OpenAiLive = OpenAiClient.layerConfig({
  apiKey: Config.redacted("OPENAI_API_KEY")
})

// Model layer
const ModelLive = OpenAiLanguageModel.model("gpt-4o-mini")

// Combine all layers
const MainLayer = Layer.mergeAll(
  ThingsDB.live,
  ThingsClient.layer,
  TodoParser.layer
).pipe(
  Layer.provideMerge(ModelLive),
  Layer.provideMerge(OpenAiLive),
  Layer.provideMerge(FetchHttpClient.layer),
  Layer.provideMerge(BunContext.layer)
)

// ============================================================================
// Run
// ============================================================================

const cli = Command.run(app, {
  name: "things",
  version: "0.1.0"
})

cli(process.argv).pipe(
  Effect.provide(MainLayer),
  BunRuntime.runMain
)
