import type { ChatFunctionTool } from "@openrouter/sdk/models";

export const baseTools: ChatFunctionTool[] = [
    {
        type: 'function' ,
        function: {
            name: 'bash' ,
            description: 'Run a bash command and return its stdout , stderr and exit code. Use it to explore the filesystem (ls, cat , find , grep , etc).' ,
            parameters: {
                type: 'object',
                properties: {
                    command: {
                        type: 'string'
                    }
                } ,
                required: ['command'],
            }
        }
    } ,
    {
        type: 'function' ,
        function: {
            name: 'read_file' ,
            description: 'Reads the file at the given path' ,
            parameters: {
                type: 'object',
                properties: {
                    path: {
                        type: 'string'
                    }
                } ,
                required: ['path'],
            }
        }
    }
];

export const subAgentTool: ChatFunctionTool = {
    type: 'function' ,
    function: {
        name: 'sub_agent' ,
        description: 'Delegate a difficult, self-contained task (deep investigation, multi-step analysis, tracing logic across many files) to a sub-agent. The sub-agent has its own fresh context and the same bash/read_file tools, but cannot see this conversation, so describe the task and any relevant context fully. Returns the sub-agent\'s final report.' ,
        parameters: {
            type: 'object' ,
            properties: {
                task: {
                    type: 'string' ,
                    description: 'A complete , standalone description of what the sub-agent should do and what it should report back.' ,
                } ,
            } ,
            required: ['task'] ,
        },
    },

};

// the sub-agent only gets the base tools, so it can't spawn sub-agents of its own
export const mainTools: ChatFunctionTool[] = [...baseTools, subAgentTool];
