# Code Review Agent (Bun + Vercel AI SDK)

This is a minimal AI-powered code review agent using Bun, Vercel AI SDK, and Google Gemini.

## Requirements
- Bun runtime
- Google Generative AI API key in env var `GOOGLE_GENERATIVE_AI_API_KEY`

## Setup
```bash
# Install dependencies
bun install
```

## Run
```bash
# Set your Gemini API key for this shell session
export GOOGLE_GENERATIVE_AI_API_KEY=YOUR_KEY

# Run the agent
bun run index.ts
```

By default, the agent will:
- Use the `getFileChangesInDirectoryTool` to read diffs from the current directory (adjust the prompt in `index.ts` as needed)
- Generate a conventional commit message via `generateCommitMessageTool`
- Write the review output to `./review.md` via `writeMarkdownFileTool`

## Tools
- `getFileChangesInDirectoryTool`: returns diffs for changed files in a directory
- `generateCommitMessageTool`: creates a conventional commit message from the current git diff
- `writeMarkdownFileTool`: writes provided markdown to a file

## Notes
- Ensure there are uncommitted or staged changes for diffs to exist.
- You can customize the prompt in `index.ts` or invoke the agent function from another script.
