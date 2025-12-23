<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Dynamic Canvas v3.0

**Agentic Spatial Engine** - Manifest reality through natural language using hybrid multi-agent AI

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Node](https://img.shields.io/badge/Node.js-≥18.0.0-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19.0.0-61DAFB.svg)](https://react.dev)

---

## Overview

Dynamic Canvas is an **agentic spatial UI engine** that transforms natural language into functional, interactive interfaces using a sophisticated multi-agent AI architecture.

Type `"Create a calculator"` → Get a fully functional, glassmorphic calculator component with working logic.

### Key Features

- 🤖 **Hybrid Multi-Agent AI** - Gemini for visuals, Claude for complex logic
- 🎨 **Spatial Canvas** - Draggable, interactive UI components
- 🧠 **Smart Orchestration** - Automatically routes tasks to optimal agents
- 🔌 **MCP Server** - Control and observe via Model Context Protocol
- 🎯 **Self-Contained** - Complete agentic system that can bolt onto anything
- ⚡ **Real-Time** - Instant UI manifestation with differential updates

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    USER COMMAND                             │
│            "Create a cryptocurrency dashboard"              │
└────────────────────────┬────────────────────────────────────┘
                         ▼
          ┌──────────────────────────────┐
          │  AGENT 1: ORCHESTRATOR       │
          │  (Gemini 3 Pro)              │
          │                              │
          │  Analyzes → Routes → Plans   │
          │  Visual vs Logic vs Hybrid   │
          └───────┬──────────────┬───────┘
                  │              │
        ┌─────────▼──────┐   ┌──▼──────────────┐
        │ AGENT 2 & 3    │   │ AGENT 4         │
        │ Gemini Builder │   │ Claude Architect│
        │ + Nano Banana  │   │ (via Bridge)    │
        │                │   │                 │
        │ Fast visuals   │   │ Complex logic   │
        │ Glassmorphism  │   │ State mgmt      │
        │ CSS/HTML       │   │ Algorithms      │
        └────────┬───────┘   └──┬──────────────┘
                 │              │
                 └──────┬───────┘
                        ▼
           ┌────────────────────────┐
           │    SPATIAL CANVAS      │
           │  Interactive Components│
           └────────────────────────┘
```

---

## Quick Start

### Prerequisites

- **Node.js** ≥ 18.0.0
- **npm** ≥ 9.0.0
- **Gemini API Key** - [Get one here](https://aistudio.google.com/app/apikey)

### Installation

```bash
# 1. Clone or download
cd dynamic-canvas-v3.0

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local and add your GEMINI_API_KEY

# 4. Start the canvas
npm run dev

# Open: http://localhost:3001
```

### First Commands

Try these in the canvas UI:

```
Add a futuristic glowing clock
Create a calculator
Build a cryptocurrency price dashboard
Add a glass terminal showing system logs
```

---

## Multi-Agent System

### AGENT 1: Orchestrator (Gemini 3 Pro)
**Role**: Master strategist and task router

- Analyzes user commands
- Decides: PATCH vs GLOBAL_RESET strategy
- Routes to appropriate agents based on complexity
- Splits hybrid tasks across multiple agents

### AGENT 2: Nano Banana Pro (Gemini 3 Pro Image)
**Role**: Visual asset generator

- Creates hero images and textures
- High-quality image generation
- 1K resolution, aspect ratio control

### AGENT 3: The Mason (Gemini 3 Flash Builder)
**Role**: Fast visual component generation

- Glassmorphic UI design
- Rapid CSS/HTML generation
- Decorative and aesthetic focus
- **System 1 Thinking**: Fast, intuitive

### AGENT 4: The Architect (Claude via Bridge)
**Role**: Complex logic and functionality

- JavaScript algorithms and state management
- Event-driven architecture
- Functional correctness and error handling
- **System 2 Thinking**: Deep reasoning

---

## MCP Server Integration

Control Dynamic Canvas programmatically via Model Context Protocol.

### Setup

1. **Install MCP Server:**
```bash
cd dynamic-canvas-mcp-server
npm install
npm run build
```

2. **Configure in Claude Code** (`~/.claude/mcp_settings.json`):
```json
{
  "mcpServers": {
    "dynamic-canvas": {
      "command": "node",
      "args": ["[path-to-project]/dynamic-canvas-mcp-server/dist/index.js"]
    }
  }
}
```

3. **Restart Claude Code** - MCP tools auto-available

### Available MCP Tools

```typescript
// Get current canvas state
get_canvas_state()

// Create components via natural language
manifest_element({
  command: "Add a calculator",
  mode: "auto" | "visual" | "logic" | "hybrid"
})

// Clear canvas
clear_canvas({ confirm: true })

// Get system logs
get_system_logs({ limit: 20 })

// Inspect specific elements
inspect_element({ element_id: "task_001" })

// Control demo mode
enable_attract_mode({ enabled: true })
```

### Agent Routing Modes

- **`auto`** (default): Orchestrator decides optimal agent
- **`visual`**: Force Gemini Builder (fast glassmorphic UI)
- **`logic`**: Force Claude Architect (complex functionality)
- **`hybrid`**: Split into visual + logic tasks

---

## Production Deployment

### Build for Production

```bash
# Build optimized bundle
npm run build

# Preview production build
npm run preview

# Serve on production
# Deploy dist/ folder to any static host
```

### Running Services

**Development:**
```bash
# Terminal 1: Canvas
npm run dev

# Terminal 2: Claude Bridge (optional)
node agent-bridge.js

# Terminal 3: MCP Server (if using MCP integration)
node dynamic-canvas-mcp-server/dist/index.js
```

**Production:**
```bash
# Use process manager (PM2 recommended)
pm2 start npm --name "dynamic-canvas" -- run dev
pm2 start agent-bridge.js --name "claude-bridge"
pm2 start dynamic-canvas-mcp-server/dist/index.js --name "mcp-server"
```

---

## Project Structure

```
dynamic-canvas-v3.0/
├── index.tsx                 # Main app with multi-agent orchestration
├── index.html                # HTML entry point
├── index.css                 # Global styles
├── vite.config.ts            # Vite configuration
├── package.json              # Dependencies and scripts
├── .env.example              # Environment template
│
├── components/               # React components
│   ├── DottedGlowBackground.tsx
│   ├── Icons.tsx
│   ├── ArtifactCard.tsx
│   └── SideDrawer.tsx
│
├── agent-bridge.js           # HTTP bridge for Claude integration
│
├── dynamic-canvas-mcp-server/   # MCP server package
│   ├── src/index.ts             # MCP server implementation
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md                # MCP-specific docs
│
├── CLAUDE_INTEGRATION.md     # Hybrid AI architecture docs
├── MCP_INTEGRATION.md        # MCP setup and usage guide
└── README.md                 # This file
```

---

## Configuration

### Environment Variables

```bash
# .env.local
GEMINI_API_KEY=your_gemini_api_key_here
```

Get your API key: https://aistudio.google.com/app/apikey

### Ports

- **3001**: Vite dev server (Canvas UI)
- **3002**: Claude HTTP bridge (optional)
- **3003**: WebSocket bridge for MCP server

---

## Development

### Run Tests

```bash
# Type check
npx tsc --noEmit

# Build check
npm run build

# Preview production
npm run preview
```

### Dev Mode Features

- **Kernel Inspector**: Click the code icon to see system logs
  - Orchestrator decisions
  - Agent routing
  - Task execution traces

- **Attract Mode**: Click sparkles icon for autonomous demo

---

## Use Cases

### Interactive Applications
```
"Create a calculator" → Functional calculator with proper state
"Build a todo list" → Full CRUD app with persistence
"Make a music sequencer" → Interactive audio interface
```

### Data Visualization
```
"Show live crypto prices" → Real-time data dashboard
"Create a weather widget" → API-integrated component
"Visualize network graph" → Interactive D3-style viz
```

### Creative Interfaces
```
"Add a holographic clock" → Futuristic UI elements
"Create a glass terminal" → Cyberpunk aesthetics
"Build a space dashboard" → Sci-fi control panels
```

---

## API Reference

### Canvas JavaScript API

Access from browser console or components:

```javascript
// Post message to spatial kernel
window.postMessage({
  type: 'PATCH',
  payload: { id: 'custom_01', html: '...', style: {...} }
}, '*');

// Access spatial API (if implemented)
window.spatial.emit('event_name', data);
window.spatial.on('event_name', handler);
```

### MCP Protocol

See `dynamic-canvas-mcp-server/README.md` for complete MCP API documentation.

---

## Troubleshooting

### Canvas won't start
- **Check Node version**: `node --version` (need ≥18)
- **Clear node_modules**: `rm -rf node_modules package-lock.json && npm install`
- **Check API key**: Verify GEMINI_API_KEY in .env.local

### Agents not responding
- **Check system logs**: Open Kernel Inspector (code icon)
- **Verify API key**: Invalid keys show in logs as "401" errors
- **Check network**: Ensure internet connection for Gemini API

### MCP connection fails
- **Canvas must be running**: Start `npm run dev` first
- **Check WebSocket**: Look for "MCP_REMOTE: Connected" in logs
- **Port conflicts**: Ensure 3003 is available

### Components appear but don't work
- **Check browser console**: Look for JavaScript errors
- **Script injection**: Some complex logic may need iframe sandbox permissions
- **State management**: Verify event handlers are properly attached

---

## Roadmap

### v1.1 - Neural Event Bus
- Inter-component communication via pub/sub
- Components can trigger and respond to events
- Build fully interactive multi-component apps

### v1.2 - Active Proprioception
- Bi-directional state sync
- Agents see actual canvas state (user drags, positions)
- Context-aware commands ("make the box in the corner red")

### v1.3 - Recursive Agency
- UI components can invoke agents
- Self-expanding interfaces
- "Load More" buttons that generate content autonomously

### v2.0 - Multi-Canvas Orchestration
- Control multiple canvases simultaneously
- Cross-canvas element migration
- Workspace management

---

## Performance

### Benchmarks

- **Orchestrator Decision**: ~1-2s (Gemini 3 Pro)
- **Visual Generation**: ~0.5-1s (Gemini 3 Flash)
- **Logic Generation**: ~2-3s (Claude via bridge)
- **Image Asset**: ~3-5s (Gemini 3 Pro Image)

### Optimization Tips

- Use `mode: "visual"` for decorative-only components (faster)
- Batch related commands in single orchestration
- Enable attract mode to pre-cache common patterns
- Reuse generated components instead of recreating

---

## Contributing

This is an experimental project exploring agentic UI systems. Contributions welcome:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

## License

Apache-2.0 - See LICENSE file for details

---

## Credits

- **Original Concept**: Agentic spatial UI engine
- **Multi-Agent Architecture**: Hybrid Gemini + Claude system
- **MCP Integration**: Model Context Protocol for agent control
- **Design Pattern**: "The Architect & The Mason" (via PAL)
- **Implementation**: Human + AI collaborative development

---

## Links

- **AI Studio App**: https://ai.studio/apps/drive/1QINzNjw_OkqLWTNp_gmQrcYN9NP_kBJO
- **Documentation**:
  - [Claude Integration](./CLAUDE_INTEGRATION.md) - Hybrid AI architecture
  - [MCP Integration](./MCP_INTEGRATION.md) - Remote control setup
  - [MCP Server](./dynamic-canvas-mcp-server/README.md) - MCP API reference

---

## Support

For issues, questions, or feature requests, please open an issue in the repository.

---

**Status**: 🟢 Production Ready
**Version**: 1.0.0
**Last Updated**: 2025-12-23

**Built with Claude Code + PAL + Human collaboration** 🚀
