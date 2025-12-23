#!/usr/bin/env node

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dynamic Canvas MCP Server
 * Remote control for the agentic spatial engine
 * Provides bidirectional communication: Control UI + Read State
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import WebSocket from 'ws';

// WebSocket server for React app connection
import { WebSocketServer } from 'ws';

let canvasConnection: WebSocket | null = null;
let connectionReady = false;
const messageQueue: any[] = [];

// Create WebSocket server for Canvas to connect to
function startWebSocketServer() {
  const wss = new WebSocketServer({ port: 3003 });

  console.error('[MCP] WebSocket server listening on ws://localhost:3003');
  console.error('[MCP] Waiting for Dynamic Canvas to connect...');

  wss.on('connection', (ws) => {
    console.error('[MCP] Dynamic Canvas connected!');
    canvasConnection = ws;
    connectionReady = true;

    // Flush queued messages
    while (messageQueue.length > 0) {
      const msg = messageQueue.shift();
      ws.send(JSON.stringify(msg));
    }

    ws.on('close', () => {
      console.error('[MCP] Canvas disconnected');
      connectionReady = false;
      canvasConnection = null;
    });

    ws.on('error', (error) => {
      console.error('[MCP] WebSocket error:', error.message);
    });
  });

  return wss;
}

// Send command to canvas
function sendToCanvas(command: any): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!connectionReady || !canvasConnection) {
      messageQueue.push(command);
      reject(new Error('Canvas not connected. Command queued.'));
      return;
    }

    const messageId = Math.random().toString(36).substring(7);
    command.id = messageId;

    const timeout = setTimeout(() => {
      reject(new Error('Canvas command timeout'));
    }, 10000);

    const handler = (data: WebSocket.RawData) => {
      const response = JSON.parse(data.toString());
      if (response.id === messageId) {
        clearTimeout(timeout);
        canvasConnection?.removeListener('message', handler);
        resolve(response.result);
      }
    };

    canvasConnection.on('message', handler);
    canvasConnection.send(JSON.stringify(command));
  });
}

// Define MCP tools
const tools: Tool[] = [
  {
    name: 'get_canvas_state',
    description: 'Get the current state of the Dynamic Canvas - all elements, positions, and properties. Call this FIRST to understand what\'s on the canvas before making changes.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'manifest_element',
    description: 'Create or update an element on the Dynamic Canvas. Generates AI-powered spatial UI components.',
    inputSchema: {
      type: 'object',
      properties: {
        command: {
          type: 'string',
          description: 'Natural language command describing what to create or modify (e.g., "Add a calculator", "Make the panel glow purple")'
        },
        mode: {
          type: 'string',
          enum: ['auto', 'visual', 'logic', 'hybrid'],
          description: 'Agent routing mode: auto (orchestrator decides), visual (Gemini only), logic (Claude only), hybrid (both)',
          default: 'auto'
        }
      },
      required: ['command']
    }
  },
  {
    name: 'clear_canvas',
    description: 'Reset the Dynamic Canvas, removing all elements and returning to blank state.',
    inputSchema: {
      type: 'object',
      properties: {
        confirm: {
          type: 'boolean',
          description: 'Must be true to confirm clearing the canvas',
          default: false
        }
      },
      required: ['confirm']
    }
  },
  {
    name: 'get_system_logs',
    description: 'Retrieve recent system logs from the Dynamic Canvas kernel showing orchestration decisions, agent activity, and execution traces.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Maximum number of log entries to return',
          default: 20
        }
      }
    }
  },
  {
    name: 'inspect_element',
    description: 'Get detailed information about a specific element on the canvas including its code, style, and behavior.',
    inputSchema: {
      type: 'object',
      properties: {
        element_id: {
          type: 'string',
          description: 'The ID of the element to inspect'
        }
      },
      required: ['element_id']
    }
  },
  {
    name: 'enable_attract_mode',
    description: 'Enable or disable attract mode - autonomous demo mode where the canvas generates content automatically.',
    inputSchema: {
      type: 'object',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'Whether to enable attract mode'
        }
      },
      required: ['enabled']
    }
  }
];

// Initialize MCP server
const server = new Server(
  {
    name: 'dynamic-canvas',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool list requests
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_canvas_state': {
        const state = await sendToCanvas({ type: 'GET_STATE' });
        return {
          content: [{
            type: 'text',
            text: JSON.stringify(state, null, 2)
          }]
        };
      }

      case 'manifest_element': {
        const { command, mode = 'auto' } = args as { command: string; mode?: string };
        const result = await sendToCanvas({
          type: 'MANIFEST',
          payload: { command, mode }
        });
        return {
          content: [{
            type: 'text',
            text: `✅ Manifest command sent: "${command}"\nMode: ${mode}\nResult: ${JSON.stringify(result)}`
          }]
        };
      }

      case 'clear_canvas': {
        const { confirm } = args as { confirm?: boolean };
        if (!confirm) {
          throw new Error('Must set confirm=true to clear canvas');
        }
        await sendToCanvas({ type: 'CLEAR' });
        return {
          content: [{
            type: 'text',
            text: '✅ Canvas cleared'
          }]
        };
      }

      case 'get_system_logs': {
        const { limit = 20 } = args as { limit?: number };
        const logs = await sendToCanvas({ type: 'GET_LOGS', payload: { limit } });
        return {
          content: [{
            type: 'text',
            text: `📋 System Logs (${logs.length} entries):\n\n${logs.join('\n')}`
          }]
        };
      }

      case 'inspect_element': {
        const { element_id } = args as { element_id: string };
        const details = await sendToCanvas({ type: 'INSPECT', payload: { id: element_id } });
        return {
          content: [{
            type: 'text',
            text: `🔍 Element: ${element_id}\n\n${JSON.stringify(details, null, 2)}`
          }]
        };
      }

      case 'enable_attract_mode': {
        const { enabled } = args as { enabled: boolean };
        await sendToCanvas({ type: 'ATTRACT_MODE', payload: { enabled } });
        return {
          content: [{
            type: 'text',
            text: `✅ Attract mode ${enabled ? 'enabled' : 'disabled'}`
          }]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{
        type: 'text',
        text: `❌ Error: ${errorMessage}`
      }],
      isError: true
    };
  }
});

// Start server
async function main() {
  console.error('[MCP] Dynamic Canvas MCP Server starting...');
  console.error('[MCP] Starting WebSocket server...');

  startWebSocketServer();

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('[MCP] MCP Server ready! Available tools:', tools.map(t => t.name).join(', '));
  console.error('[MCP] Open Dynamic Canvas (localhost:3001) to establish connection');
}

main().catch((error) => {
  console.error('[MCP] Fatal error:', error);
  process.exit(1);
});
