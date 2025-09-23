import { stepCountIs, streamText } from "ai";
import { google } from "@ai-sdk/google";
import { SYSTEM_PROMPT } from "./prompts";
import {
	getFileChangesInDirectoryTool,
	generateCommitMessageTool,
	writeMarkdownFileTool,
} from "./tools";

const codeReviewAgent = async (prompt: string) => {
	const result = streamText({
		model: google("models/gemini-2.5-flash"),
		prompt,
		system: SYSTEM_PROMPT,
			tools: {
				getFileChangesInDirectoryTool,
				generateCommitMessageTool,
				writeMarkdownFileTool,
			},
		stopWhen: stepCountIs(10),
	});

	for await (const chunk of result.textStream) {
		process.stdout.write(chunk);
	}
};

// Example: ask the agent to review, propose a commit message, and save markdown output
await codeReviewAgent(
	"Review the code changes in './' directory, make your reviews and suggestions file by file. Then generate a conventional commit message for these changes, and finally write your full review to './review.md'.",
);
console.log("Hello via Bun!");