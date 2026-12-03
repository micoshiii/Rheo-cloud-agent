export type Usage = {
  promptTokens: number;
  completionTokens: number;
};

export type ToolResult =
  { exitCode: number; stdout: string; stderr: string }
  | { result: string }
  | { error: string };