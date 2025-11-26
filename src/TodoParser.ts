/**
 * TodoParser service - uses AI to parse natural language into structured todos
 */
import { AiError, LanguageModel } from "@effect/ai";
import { Context, Effect, Layer } from "effect";
import { Area, ParsedTodo, Project, Tag } from "./Schema.js";

// ============================================================================
// Context for AI parsing
// ============================================================================

export interface ThingsContext {
  readonly projects: ReadonlyArray<Project>;
  readonly areas: ReadonlyArray<Area>;
  readonly tags: ReadonlyArray<Tag>;
}

// ============================================================================
// TodoParser Service
// ============================================================================

export class TodoParser extends Context.Tag("TodoParser")<
  TodoParser,
  {
    /**
     * Parse natural language input into a structured todo
     */
    readonly parse: (
      input: string,
      context: ThingsContext,
    ) => Effect.Effect<
      ParsedTodo,
      AiError.AiError,
      LanguageModel.LanguageModel
    >;
  }
>() {
  static layer = Layer.succeed(TodoParser, {
    parse: (input: string, context: ThingsContext) =>
      Effect.gen(function* () {
        // Build the system prompt with context including UUIDs
        const projectsXml = context.projects
          .filter((p) => p.title !== null)
          .map((p) => `<project id="${p.uuid}">${p.title}</project>`)
          .join("\n  ");

        const areasXml = context.areas
          .filter((a) => a.title !== null)
          .map((a) => `<area id="${a.uuid}">${a.title}</area>`)
          .join("\n  ");

        const tagNames = context.tags
          .map((t) => t.title)
          .filter((t): t is string => t !== null);

        const systemPrompt = `You are a task parsing assistant for Things 3, a task management app.

Your job is to parse natural language task descriptions and extract structured information.

Available Projects (use the id attribute for listId):
<projects>
  ${projectsXml || "None"}
</projects>

Available Areas (use the id attribute for listId if no project matches):
<areas>
  ${areasXml || "None"}
</areas>

Available Tags:
<tags>
  ${tagNames.length > 0 ? tagNames.map((t) => `<tag>${t}</tag>`).join("\n  ") : "None"}
</tags>

Guidelines:
1. Extract a clean, actionable title from the input
2. If the task clearly belongs to a project (by topic/context), set listId to that project's id
3. If no project fits but an area does, set listId to that area's id
4. Add relevant tags if they fit the task (use the exact tag names)
5. If the user mentions "today" or urgency, set addToToday to true
6. Extract any dates mentioned (deadline, when to start)
7. Add helpful notes if the input contains extra context worth preserving

Be smart about matching - if someone says "call doctor" and there's a "Health" area, use its id.
If someone says "fix bug in app" and there's an "App Development" project, use its id.`;

        const userPrompt = `Parse this task: "${input}"`;

        // Use generateObject for structured output - handles JSON parsing and schema validation
        const response = yield* LanguageModel.generateObject({
          prompt: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          schema: ParsedTodo,
          objectName: "ParsedTodo",
        });

        return response.value;
      }),
  });
}
