import { agentQueue } from "@repo/queue/index";
import express from "express";

const app = express();
app.use(express.json());

app.post("/chat" , (req, res)=>{
    const data = req.body;
    const { prompt , installation_id , userName , repoName  } =  data;

    agentQueue.add("agent-queue" ,{data} );
    console.log("queued...");

    res.status(200).json({
        message: "hie"
    })
})

app.listen(3000, ()=>{
    console.log("server running on port 3000")
});
