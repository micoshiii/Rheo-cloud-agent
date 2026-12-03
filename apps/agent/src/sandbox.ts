import { CommandExitError, Sandbox, TimeoutError } from "e2b";
import { config } from "./config";
import type { ToolResult } from "./types";

// Represents a workspace containing an E2B sandbox and the cloned repository path.
export interface Workspace {
  sandbox: Sandbox;
  repoPath: string;
}

// Limits output size to avoid sending excessively large results to the LLM.
function truncate(value: string, limit = config.maxToolOutputChars): string {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit)}\n...[truncated ${value.length - limit} chars]`;
}

// Wraps shell arguments in quotes to prevent special characters from being interpreted as commands.
export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

// Allows only HTTPS or SSH Git repository URLs to reject unexpected input formats.
export function assertRepoUrl(repoUrl: string): void {
  if (!/^(https:\/\/[^\s]+|git@[^\s:]+:[^\s]+)$/.test(repoUrl)) {
    throw new Error("repoUrl must be an https:// or git@ URL");
  }
}

// Creates an E2B sandbox, creates a session-specific directory, and clones the repository into it.
export async function createWorkspace(
  sessionId: string,
  repoUrl: string,
): Promise<Workspace> {
  // Validate the repository URL before using it in a shell command.
  assertRepoUrl(repoUrl);

  // Creates a cloud sandbox with a configured lifetime and session metadata.
  const sandbox = await Sandbox.create({
    timeoutMs: config.sandboxTimeoutMs,
    metadata: { app: "rheo-cloud-agent", sessionId },
  });

  // Gives each session its own repository directory.
  const repoPath = `/home/user/workspaces/${sessionId}`;

  try {
    // Creates the parent workspace directory if it doesn't already exist.
    await sandbox.commands.run("mkdir -p /home/user/workspaces", {
      timeoutMs: 10_000,
    });

    // Clones only the latest Git history to save time and storage.
    // shellQuote protects both dynamically inserted shell arguments.
    await sandbox.commands.run(
      `git clone --depth 1 ${shellQuote(repoUrl)} ${shellQuote(repoPath)}`,
      { timeoutMs: 120_000 },
    );
  } catch (err) {
    // Terminates the sandbox if workspace creation or cloning fails.
    await sandbox.kill().catch(() => {});
    throw err;
  }

  // Returns the sandbox instance and repository location.
  return { sandbox, repoPath };
}

// Terminates the E2B sandbox to release cloud resources.
export async function destroyWorkspace(sandbox: Sandbox): Promise<void> {
  await sandbox.kill().catch(() => {});
}

// BASIC FLOW OF SANDBOX ~ 
//Create sandbox — Sandbox.create()
//Create workspace — mkdir -p
//Clone repository — git clone
//Execute commands — runBash()
//Read files — readFile()
//Destroy sandbox — sandbox.kill()

// Executes a shell command inside the sandbox with a timeout and returns its result.
export async function runBash(
  sandbox: Sandbox,
  cwd: string,
  command: string,
): Promise<ToolResult> {
  try {
    // Runs the command in the specified directory; E2B enforces the timeout.
    const result = await sandbox.commands.run(command, {
      cwd,
      timeoutMs: config.toolTimeoutMs,
    });

    // Returns the exit code and truncated standard output/error.
    return {
      exitCode: result.exitCode,
      stdout: truncate(result.stdout),
      stderr: truncate(result.stderr),
    };
  } catch (err) {
    // Handles commands that exit unsuccessfully while preserving their output.
    if (err instanceof CommandExitError) {
      return {
        exitCode: err.exitCode,
        stdout: truncate(err.stdout),
        stderr: truncate(err.stderr),
      };
    }

    // Converts command timeouts into a standard timeout result (exit code 124).
    if (err instanceof TimeoutError) {
      return {
        exitCode: 124,
        stdout: "",
        stderr: `Command timed out after ${config.toolTimeoutMs}ms`,
      };
    }

    // Handles unexpected execution errors.
    return { exitCode: 1, stdout: "", stderr: String(err) };
  }
}

// Reads a file from the sandbox and returns its contents with an output size limit.
export async function readFile(
  sandbox: Sandbox,
  path: string,
): Promise<ToolResult> {
  try {
    const content = await sandbox.files.read(path);

    // Returns file contents as stdout, truncating excessively large files.
    return { exitCode: 0, stdout: truncate(content), stderr: "" };
  } catch (err) {
    // Returns an error result if the file cannot be read.
    return { exitCode: 1, stdout: "", stderr: String(err) };
  }
}