/**
 * TodoParser service - uses AI to parse natural language into structured todos
 */
import { AiError, LanguageModel } from "@effect/ai"
import { Context, Effect, Layer, Schema } from "effect"
import { Area, ParsedTodo, Project, Tag } from "./Schema.js"

// ============================================================================
// Error types
// ============================================================================

export class TodoParserError extends Schema.TaggedError<TodoParserError>()(
  "TodoParserError",
  {
    message: Schema.String,
    cause: Schema.optional(Schema.Unknown)
  }
) {}

// ============================================================================
// Context for AI parsing
// ============================================================================

export interface ThingsContext {
  readonly projects: ReadonlyArray<Project>
  readonly areas: ReadonlyArray<Area>
  readonly tags: ReadonlyArray<Tag>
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
      context: ThingsContext
    ) => Effect.Effect<ParsedTodo, TodoParserError | AiError.AiError, LanguageModel.LanguageModel>
  }
>() {
  static layer = Layer.succeed(TodoParser, {
    parse: (input: string, context: ThingsContext) =>
      Effect.gen(function* () {
        // Build the system prompt with context
        const projectNames = context.projects
          .map((p) => p.title)
          .filter((t): t is string => t !== null)
        
        const areaNames = context.areas
          .map((a) => a.title)
          .filter((t): t is string => t !== null)
        
        const tagNames = context.tags
          .map((t) => t.title)
          .filter((t): t is string => t !== null)

        const systemPrompt = `You are a task parsing assistant for Things 3, a task management app.

Your job is to parse natural language task descriptions and extract structured information.

Available Projects: ${projectNames.length > 0 ? projectNames.join(", ") : "None"}
Available Areas: ${areaNames.length > 0 ? areaNames.join(", ") : "None"}  
Available Tags: ${tagNames.length > 0 ? tagNames.join(", ") : "None"}

Guidelines:
1. Extract a clean, actionable title from the input
2. If the task clearly belongs to a project (by topic/context), suggest that project
3. If no project fits but an area does, suggest that area
4. Add relevant tags if they fit the task
5. If the user mentions "today" or urgency, set addToToday to true
6. Extract any dates mentioned (deadline, when to start)
7. Add helpful notes if the input contains extra context worth preserving

Be smart about matching - if someone says "call doctor" and there's a "Health" area, assign it there.
If someone says "fix bug in app" and there's a "App Development" project, assign it there.

Return ONLY valid JSON matching this schema:
{
  "title": "string (required)",
  "notes": "string (optional)",
  "projectName": "string (optional, must match available project)",
  "areaName": "string (optional, must match available area)",
  "tagNames": ["string"] (optional, must match available tags),
  "addToToday": boolean (optional),
  "deadline": "YYYY-MM-DD" (optional),
  "whenDate": "YYYY-MM-DD" (optional)
}

Return ONLY valid JSON - no markdown code blocks, no explanation.`

        const userPrompt = `Parse this task: "${input}"`

        // Use the LanguageModel to generate structured output
        const response = yield* LanguageModel.generateText({
          prompt: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })

        // Parse the response as JSON
        const text = response.text.trim()
        
        // Try to extract JSON from the response (handle markdown code blocks)
        let jsonText = text
        if (text.startsWith("```")) {
          const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
          if (match && match[1]) {
            jsonText = match[1]
          }
        }

        try {
          const parsed = JSON.parse(jsonText)
          
          // Decode using Schema
          const decoded = yield* Schema.decodeUnknown(ParsedTodo)(parsed).pipe(
            Effect.mapError((e) => new TodoParserError({
              message: `Failed to decode AI response: ${e.message}`,
              cause: e
            }))
          )

          return decoded
        } catch (e) {
          // If JSON parsing fails, create a simple todo with the original input
          return new ParsedTodo({
            title: input
          })
        }
      })
  })
}
