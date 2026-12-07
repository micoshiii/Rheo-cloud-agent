import { Worker } from "bullmq";
import { Sandbox } from "e2b";
import { redisConnection } from "@repo/queue/connection";
import { AGENT_QUEUE_NAME , WORKER_CONCURRENCY , githubApp } from "./config";
import { runMainAgent } from "./agent";
import { createInstallationToken , getAppBotIdentity , revokeInstallationToken } from "@repo/github";

const worker = new Worker(
  AGENT_QUEUE_NAME , async (job)=>{

    const { userName , repoName , installation_id , prompt} =job.data.data
  const REPO_URL= `https://github.com/${userName}/${repoName}`;
  const REPO_PATH=`home/${repoName}`;

console.log("Minting GitHub installation token...");
const githubToken = await createInstallationToken(githubApp, String(installation_id), repoName);
const botIdentity = await getAppBotIdentity(githubApp, githubToken.token);
console.log(`GitHub token expires at ${githubToken.expiresAt}`);

console.log("Starting Sandbox");
const startTime = Date.now();
// gh and the credential helper below both read the token from the environment
const sandbox = await Sandbox.create({
  envs: { GITHUB_TOKEN: githubToken.token, GH_TOKEN: githubToken.token },
});

try {
console.log(`It took ${ (Date.now() - startTime) / 1000 } seconds to start the sandbox`);
console.log(`Sandbox started: ${sandbox.sandboxId}`);

// read the token from the env at use time so it is never written into .git/config
await sandbox.commands.run(
  [
    `git config --global credential.helper '!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f'`,
    `git config --global user.name '${botIdentity.name}'`,
    `git config --global user.email '${botIdentity.email}'`,
  ].join(" && "),
);

console.log(`Cloning ${REPO_URL}...`);
await sandbox.commands.run(`git clone --depth 1 ${REPO_URL} ${REPO_PATH}` , { timeoutMs: 120_000 });

const finalAnswer = await runMainAgent({ sandbox , repoPath: REPO_PATH });

console.log(finalAnswer);
} finally {
  await sandbox.kill();
  await revokeInstallationToken(githubToken.token);
}


  }, {
    connection: redisConnection ,
    concurrency: WORKER_CONCURRENCY
  }
)

export { worker };
