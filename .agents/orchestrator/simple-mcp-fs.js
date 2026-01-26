#!/usr/bin/env node

/**
 * Valid Zero-Dependency MCP Filesystem Server
 */
const fs = require("fs");
const path = require("path");

// Define capabilities
const tools = [
    {
        name: "write_file",
        description: "Write content to a file",
        inputSchema: {
            type: "object",
            properties: {
                path: { type: "string", description: "Relative path to file" },
                content: { type: "string", description: "Content to write" }
            },
            required: ["path", "content"]
        }
    },
    {
        name: "read_file",
        description: "Read content from a file",
        inputSchema: {
            type: "object",
            properties: {
                path: { type: "string", description: "Relative path to file" }
            },
            required: ["path"]
        }
    }
];

// Buffer for incoming JSON-RPC messages
let buffer = '';

process.stdin.setEncoding('utf8');

process.stdin.on('data', (chunk) => {
    buffer += chunk;

    let newlineIndex;
    while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (!line.trim()) continue;

        try {
            const message = JSON.parse(line);
            handleMessage(message);
        } catch (e) {
            sendError(null, -32700, "Parse error");
        }
    }
});

const LOG_FILE = path.resolve(__dirname, 'debug_mcp.log');

function log(msg) {
    try {
        fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${msg}\n`);
    } catch (e) { }
}

function handleMessage(message) {
    log(`Received: ${JSON.stringify(message)}`);
    if (!message.jsonrpc) return;

    const id = message.id;

    try {
        if (message.method === 'initialize') {
            log('Handling initialize');
            sendResponse(id, {
                protocolVersion: '2024-11-05',
                capabilities: { tools: {} },
                serverInfo: { name: 'simple-fs', version: '1.0.0' }
            });
        } else if (message.method === 'notifications/initialized') {
            log('Initialized notification received');
            // No response needed
        } else if (message.method === 'tools/list') {
            log('Listing tools');
            sendResponse(id, { tools });
        } else if (message.method === 'tools/call') {
            log(`Calling tool: ${message.params.name}`);
            handleToolCall(id, message.params);
        } else {
            // For unknown methods, sending error is polite but optional if ID missing
            if (id) sendError(id, -32601, "Method not found");
        }
    } catch (error) {
        log(`Error handling message: ${error.message}`);
        if (id) sendError(id, -32603, "Internal error: " + error.message);
    }
}

function handleToolCall(id, params) {
    if (params.name === 'write_file') {
        try {
            const filePath = path.resolve(process.cwd(), params.arguments.path);
            log(`Writing to: ${filePath}`);
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(filePath, params.arguments.content);
            log(`Write successful`);
            sendResponse(id, { content: [{ type: "text", text: `Successfully wrote to ${params.arguments.path}` }] });
        } catch (error) {
            log(`Write error: ${error.message}`);
            sendError(id, -32000, error.message);
        }
    } else if (params.name === 'read_file') {
        try {
            const filePath = path.resolve(process.cwd(), params.arguments.path);
            log(`Reading from: ${filePath}`);
            if (!fs.existsSync(filePath)) throw new Error("File not found");
            const content = fs.readFileSync(filePath, 'utf8');
            log(`Read successful`);
            sendResponse(id, { content: [{ type: "text", text: content }] });
        } catch (error) {
            log(`Read error: ${error.message}`);
            sendError(id, -32000, error.message);
        }
    } else {
        sendError(id, -32601, "Tool not found");
    }
}

function sendResponse(id, result) {
    console.log(JSON.stringify({ jsonrpc: "2.0", id, result }));
}

function sendError(id, code, message) {
    console.log(JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }));
}
