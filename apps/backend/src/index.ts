import { agentQueue } from "@repo/queue/index";
import express from "express";

const app = express();
app.use(express.json());

app.post("/chat" , (req, res)=>{
    const { prompt , installation_id , userName , repoName  } =  req.body;

    if (!installation_id) {
        res.status(400).json({
            message: "installation_id is required"
        });
        return;
    }

    // installation_id comes from the API request, never from the worker's env
    const data = { prompt , installation_id , userName , repoName };

    agentQueue.add("agent-queue" ,{data} );
    console.log("queued...");

    res.status(200).json({
        message: "hie"
    })
})

app.listen(3000, ()=>{
    console.log("server running on port 3000")
});
