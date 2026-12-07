import { Worker } from "bullmq";
import { Sandbox } from "e2b";
import { redisConnection } from "@repo/queue/connection";
import { AGENT_QUEUE_NAME , WORKER_CONCURRENCY } from "./config";
import { runMainAgent } from "./agent";

const worker = new Worker(
  AGENT_QUEUE_NAME , async (job)=>{

    const { userName , repoName , installation_id , prompt} =job.data.data
  const REPO_URL= `https://github.com/${userName}/${repoName}`;
  const REPO_PATH=`home/${repoName}`;


console.log("Starting Sandbox");
const startTime = Date.now();
const sandbox = await Sandbox.create();

console.log(`It took ${ (Date.now() - startTime) / 1000 } seconds to start the sandbox`);
console.log(`Sandbox started: ${sandbox.sandboxId}`);

console.log(`Cloning ${REPO_URL}...`);
await sandbox.commands.run(`git clone --depth 1 ${REPO_URL} ${REPO_PATH}` , { timeoutMs: 120_000 });

const finalAnswer = await runMainAgent({ sandbox , repoPath: REPO_PATH });

console.log(finalAnswer);

await sandbox.kill();


  }, {
    connection: redisConnection ,
    concurrency: WORKER_CONCURRENCY
  }
)

export { worker };
