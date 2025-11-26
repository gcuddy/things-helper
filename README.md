# things-helper

A CLI tool for adding tasks to Things 3 using natural language and AI.

## Features

- **Natural language task parsing** - Say "call city md" and AI will parse it into a structured todo
- **Smart project/area assignment** - AI matches tasks to your existing Things projects and areas
- **Tag suggestions** - Automatically suggests relevant tags based on task content
- **Dry run mode** - Preview what would be added before actually creating the todo

## Installation

```bash
bun install
```

## Setup

1. Create a `.env` file with your OpenAI API key:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```

2. Make sure Things 3 is installed on your Mac.

## Usage

### Add a task

```bash
# Add a task with AI parsing
bun run src/main.ts add "call city md"

# Preview without adding (dry run)
bun run src/main.ts add --dry-run "buy groceries tomorrow"
```

The AI will:
- Parse your natural language into a clean task title
- Match it to the appropriate project or area from your Things database
- Suggest relevant tags
- Extract dates if mentioned (deadline, start date)
- Add notes if context is provided

### List projects

```bash
bun run src/main.ts projects
```

### List areas

```bash
bun run src/main.ts areas
```

### List tags

```bash
bun run src/main.ts tags
```

### Help

```bash
bun run src/main.ts --help
bun run src/main.ts add --help
```

## How it works

1. **Reads from Things SQLite database** - Gets your projects, areas, and tags for context
2. **AI parsing** - Uses OpenAI to parse natural language and match to your Things setup
3. **URL scheme** - Creates todos via Things URL scheme (`things:///json`)

## Tech stack

- [Effect](https://effect.website) - TypeScript framework for type-safe, composable code
- [@effect/cli](https://effect-ts.github.io/effect/docs/cli) - CLI framework
- [@effect/ai](https://effect-ts.github.io/effect/docs/ai/ai) - AI integration
- [@effect/sql-sqlite-bun](https://effect-ts.github.io/effect/docs/sql-sqlite-bun) - SQLite client
- [Bun](https://bun.sh) - JavaScript runtime
