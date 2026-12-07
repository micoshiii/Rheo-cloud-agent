import type { Sandbox } from "e2b";
import { CommandExitError } from "e2b";

export async function runBash(sandbox: Sandbox, repoPath: string, command: string){
    try{
        const result = await sandbox.commands.run(command , { cwd: repoPath });
    return {
        exitCode: result.exitCode,
        stdout: result.stdout.toString(),
        stderr: result.stderr.toString(),
    };
    }catch(err){
        // commands.run throws on a non-zero exit code; pass it back to the model as a result
     if (err instanceof CommandExitError) {
      return {
        exitCode: err.exitCode,
        stdout: err.stdout,
        stderr: err.stderr,
            };
       }
     throw err;
     }
    }


export async function readFile(sandbox: Sandbox, path: string){
   try {
    const content = await sandbox.files.read(path);
    return { exitCode: 0, stdout: content, stderr: '' };
  } catch (err) {
    return { exitCode: 1, stdout: '', stderr: String(err) };
  }
}
