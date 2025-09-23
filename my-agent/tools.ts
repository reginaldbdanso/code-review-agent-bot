import { generateText, tool } from "ai";
import { simpleGit } from "simple-git";
import { z } from "zod";
import { google } from "@ai-sdk/google";
import { promises as fs } from "fs";
import * as path from "path";

const excludeFiles = ["dist", "bun.lock"];

const fileChange = z.object({
  rootDir: z.string().min(1).describe("The root directory"),
});

type FileChange = z.infer<typeof fileChange>;

async function getFileChangesInDirectory({ rootDir }: FileChange) {
  const git = simpleGit(rootDir);
  const summary = await git.diffSummary();
  const diffs: { file: string; diff: string }[] = [];

  for (const file of summary.files) {
    if (excludeFiles.includes(file.file)) continue;
    const diff = await git.diff(["--", file.file]);
    diffs.push({ file: file.file, diff });
  }

  return diffs;
}

export const getFileChangesInDirectoryTool = tool({
  description: "Gets the code changes made in given directory",
  inputSchema: fileChange,
  execute: getFileChangesInDirectory,
});

// ---------------------------------------------
// Commit message generation tool
// ---------------------------------------------

const commitMessageInput = z.object({
  rootDir: z.string().min(1).describe("Path to the git repository root to diff"),
  style: z
    .enum(["conventional", "short", "detailed"]) // optional flavor
    .optional()
    .describe("Commit message style. Default: conventional"),
});

type CommitMessageInput = z.infer<typeof commitMessageInput>;

async function generateCommitMessage({ rootDir, style }: CommitMessageInput) {
  const git = simpleGit(rootDir);
  // Get working tree diff (uncommitted changes). If none, try staged diff.
  let diff = await git.diff();
  if (!diff.trim()) {
    diff = await git.diff(["--cached"]);
  }

  if (!diff.trim()) {
    return {
      message:
        "No changes found to generate a commit message. Make sure there are unstaged or staged changes.",
    };
  }

  // Limit diff length to keep prompt manageable
  const MAX_CHARS = 60_000;
  const diffSnippet = diff.length > MAX_CHARS ? diff.slice(0, MAX_CHARS) : diff;

  const styleHint =
    style === "short"
      ? "Write just a concise subject line."
      : style === "detailed"
      ? "Write a Conventional Commit subject and a detailed body with bullet points and BREAKING CHANGES if applicable."
      : "Use Conventional Commits. Subject line only if possible, <= 72 chars.";

  const prompt = `You are an expert at crafting high-quality commit messages.
Generate a commit message for the following git diff.

Guidelines:
- Prefer Conventional Commits: feat|fix|docs|refactor|test|chore|perf|build|ci|style(scope?): subject
- Subject: imperative mood, lowercase, <= 72 characters
- If needed, include a body with details and bullet points
- If there are breaking changes, add a BREAKING CHANGES section

${styleHint}

DIFF START
${diffSnippet}
DIFF END`;

  const { text } = await generateText({
    model: google("models/gemini-2.5-flash"),
    prompt,
  });

  // Extract first non-empty line as subject; keep full text as fallback
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const first = lines.find((l) => l.length > 0) ?? "chore: update";
  const subject = first.length > 80 ? first.slice(0, 79) : first;

  return { message: subject || text };
}

export const generateCommitMessageTool = tool({
  description:
    "Generates a Conventional Commit style message from the current git diff in a directory",
  inputSchema: commitMessageInput,
  // Return shape should be serializable; we'll return { message }
  execute: generateCommitMessage,
});

// ---------------------------------------------
// Markdown file writer tool
// ---------------------------------------------

const writeMarkdownInput = z.object({
  filePath: z.string().min(1).describe("Where to write the markdown (relative or absolute)"),
  content: z.string().min(1).describe("Markdown content to write"),
});

type WriteMarkdownInput = z.infer<typeof writeMarkdownInput>;

async function writeMarkdownFile({ filePath, content }: WriteMarkdownInput) {
  const resolved = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);

  await fs.mkdir(path.dirname(resolved), { recursive: true });
  await fs.writeFile(resolved, content, "utf8");
  const bytes = Buffer.byteLength(content, "utf8");
  return { filePath: resolved, bytesWritten: bytes };
}

export const writeMarkdownFileTool = tool({
  description: "Writes provided content to a markdown file at a given path",
  inputSchema: writeMarkdownInput,
  execute: writeMarkdownFile,
});
