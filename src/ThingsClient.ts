/**
 * ThingsClient service - writes to Things 3 via URL scheme
 *
 * Uses the Things URL scheme with JSON for creating todos:
 * @see https://culturedcode.com/things/support/articles/2803573/
 */
import { Command, CommandExecutor } from "@effect/platform";
import { Context, Effect, Layer, Schema } from "effect";
import { ParsedTodo, ThingsJsonTodo } from "./Schema.js";

// ============================================================================
// Error types
// ============================================================================

export class ThingsClientError extends Schema.TaggedError<ThingsClientError>()(
  "ThingsClientError",
  {
    message: Schema.String,
    cause: Schema.optional(Schema.Unknown),
  },
) {}

// ============================================================================
// ThingsClient Service
// ============================================================================

export class ThingsClient extends Context.Tag("ThingsClient")<
  ThingsClient,
  {
    /**
     * Create a todo in Things using the URL scheme
     */
    readonly createTodo: (
      todo: ParsedTodo,
    ) => Effect.Effect<
      void,
      ThingsClientError,
      CommandExecutor.CommandExecutor
    >;

    /**
     * Open Things URL scheme (for any URL)
     */
    readonly openUrl: (
      url: string,
    ) => Effect.Effect<
      void,
      ThingsClientError,
      CommandExecutor.CommandExecutor
    >;
  }
>() {
  static layer = Layer.succeed(ThingsClient, {
    createTodo: (todo) =>
      Effect.gen(function* () {
        // Build the Things JSON object
        // Note: ParsedTodo uses NullOr (for OpenAI compatibility) while ThingsJsonTodo
        // uses optional (for URL scheme JSON output), so we convert null → undefined
        const thingsTodo = new ThingsJsonTodo({
          type: "to-do",
          attributes: {
            title: todo.title,
            notes: todo.notes ?? undefined,
            when: todo.addToToday ? "today" : (todo.whenDate ?? undefined),
            deadline: todo.deadline ?? undefined,
            tags: todo.tagNames ?? undefined,
            list: todo.projectName ?? undefined,
            // Note: if no project, we could use area, but Things URL scheme
            // doesn't directly support area assignment for todos
          },
        });

        // Encode as JSON
        const jsonData = JSON.stringify([thingsTodo]);

        console.log("json data", jsonData);

        // URL encode the JSON
        const encodedJson = encodeURIComponent(jsonData);

        // Build the URL
        const url = `things:///json?data=${encodedJson}`;

        // Open the URL using macOS `open` command
        const result = yield* Command.make("open", url).pipe(
          Command.exitCode,
          Effect.mapError(
            (e) =>
              new ThingsClientError({
                message: `Failed to open Things URL: ${e}`,
                cause: e,
              }),
          ),
        );

        if (result !== 0) {
          return yield* Effect.fail(
            new ThingsClientError({
              message: `Things URL scheme returned non-zero exit code: ${result}`,
            }),
          );
        }
      }),

    openUrl: (url) =>
      Effect.gen(function* () {
        const result = yield* Command.make("open", url).pipe(
          Command.exitCode,
          Effect.mapError(
            (e) =>
              new ThingsClientError({
                message: `Failed to open URL: ${e}`,
                cause: e,
              }),
          ),
        );

        if (result !== 0) {
          return yield* Effect.fail(
            new ThingsClientError({
              message: `open command returned non-zero exit code: ${result}`,
            }),
          );
        }
      }),
  });
}
