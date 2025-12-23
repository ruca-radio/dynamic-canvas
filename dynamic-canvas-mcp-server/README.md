# Dynamic Canvas MCP Server

**Remote control for the Dynamic Canvas agentic spatial engine**

## Architecture

```
┌─────────────┐     MCP Protocol      ┌──────────────┐
│ Claude Code │ ◄─────────stdio─────► │  MCP Server  │
│   (Agent)   │                        │  (Sidecar)   │
└─────────────┘                        └──────┬───────┘
                                              │
                                        WebSocket
                                        ws://3003
                                              │
                                       ┌──────▼───────┐
                                       │  React App   │
                                       │   (Canvas)   │
                                       │              │
                                       │ ┌──────────┐ │
                                       │ │Orchestr. │ │
                                       │ │  Gemini  │ │
                                       │ │  Claude  │ │
                                       │ └──────────┘ │
                                       └──────────────┘
```

## Features

### Bidirectional Control

**INPUT** - Read canvas state:
- Get all elements and their properties
- Inspect specific components
- Monitor system logs
- Track agent activity

**OUTPUT** - Send requirements:
- Manifest new elements via natural language
- Control attract mode
- Clear canvas
- Fine-tune agent routing (visual/logic/hybrid)

### MCP Tools

```typescript
// Get current canvas state
get_canvas_state()

// Create UI components
manifest_element({
  command: "Add a calculator",
  mode: "auto" | "visual" | "logic" | "hybrid"
})

// Clear everything
clear_canvas({ confirm: true })

// Get system logs
get_system_logs({ limit: 20 })

// Inspect specific element
inspect_element({ element_id: "task_001" })

// Enable demo mode
enable_attract_mode({ enabled: true })
```

## Installation

```bash
cd dynamic-canvas-mcp-server
npm install
npm run build
```

## Usage

### 1. Start Dynamic Canvas
```bash
cd .. # Back to root
npm run dev
# Canvas: http://localhost:3001
```

### 2. Configure MCP Server in Claude Code

Add to your Claude Code MCP settings (`~/.claude/mcp_settings.json`):

```json
{
  "mcpServers": {
    "dynamic-canvas": {
      "command": "node",
      "args": ["/path/to/dynamic-canvas-mcp-server/dist/index.js"]
    }
  }
}
```

### 3. Use from Claude Code

```
Claude: Use get_canvas_state to see what's on the canvas

Claude: Use manifest_element with command "Create a glowing calculator"

Claude: Use get_system_logs to see what the agents did
```

## Example Workflow

```typescript
// 1. Check what exists
const state = await get_canvas_state();
console.log(state.elements);

// 2. Add new element (agents decide routing)
await manifest_element({
  command: "Add a real-time crypto price ticker",
  mode: "auto" // Orchestrator decides Gemini vs Claude
});

// 3. Check logs to see which agents were used
const logs = await get_system_logs({ limit: 10 });
// Shows: "CLAUDE_LOGIC: Executing..." or "GEMINI_BUILDER: ..."

// 4. Inspect the generated element
await inspect_element({ element_id: "task_crypto_001" });
```

## Agent Routing Modes

- **`auto`** (default): Orchestrator analyzes and routes optimally
- **`visual`**: Forces Gemini Builder (fast glassmorphic UI)
- **`logic`**: Forces Claude Architect (complex functionality)
- **`hybrid`**: Splits into visual + logic tasks

## Development

```bash
# Watch mode
npm run dev

# Build
npm run build

# Test connection
# Terminal 1: npm run dev (start server)
# Terminal 2: Open http://localhost:3001
# Check MCP server logs for "Dynamic Canvas connected!"
```

## Benefits vs HTTP Bridge

| Feature | HTTP Bridge | MCP Server |
|---------|-------------|------------|
| **Discovery** | Manual config | Auto-available in Claude Code |
| **Protocol** | Custom HTTP | Standard MCP |
| **Portability** | Locked to one instance | Any MCP client can use |
| **Tooling** | Build from scratch | MCP SDK handles everything |
| **Integration** | Hardcoded endpoints | Native tool interface |

## Troubleshooting

**MCP Server starts but no connection:**
- Ensure Dynamic Canvas is running on `localhost:3001`
- Check browser console for WebSocket errors
- Verify port 3003 is not blocked

**Commands timeout:**
- Canvas might be orchestrating (wait for `ENGINE: IDLE_READY`)
- Check system logs with `get_system_logs()`

**Agent routing not working:**
- Check `mode` parameter (auto/visual/logic/hybrid)
- Inspect logs to see Orchestrator's reasoning

## Architecture Notes

**Why this design?**
1. **Canvas contains all logic** - Multi-agent workers, UI/UX generation
2. **MCP server provides requirements** - What to build, not how
3. **Bidirectional** - Can control AND observe
4. **Bolt-on ready** - Works with any MCP client (Claude Code, VS Code, etc.)

This follows PAL's "Sidecar Controller" pattern - the MCP server is a remote control for a living, autonomous system.

## License

Apache-2.0
