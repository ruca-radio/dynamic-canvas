/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * AGENT BRIDGE - HTTP Relay for Claude Integration
 * Exposes Claude's reasoning capabilities to the Dynamic Canvas frontend
 */

import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3002;

// Production-grade error handling
process.on('uncaughtException', (error) => {
    console.error('[BRIDGE] Uncaught Exception:', error);
    // Don't exit - keep bridge alive
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('[BRIDGE] Unhandled Rejection at:', promise, 'reason:', reason);
});

// CORS - restrict to localhost origins only
app.use(cors({
    origin: ['http://localhost:3001', 'http://localhost:3000'],
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// Request timeout middleware
app.use((req, res, next) => {
    req.setTimeout(30000); // 30 second timeout
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'alive', agent: 'CLAUDE_ARCHITECT', version: '1.0.0' });
});

/**
 * AGENT 4: CLAUDE LOGIC CORE
 * Handles complex JavaScript logic, state management, and algorithmic tasks
 */
app.post('/agent/logic', async (req, res) => {
    try {
        const { task, context, existingElements } = req.body;

        console.log('[BRIDGE] Claude Logic Request:', {
            taskId: task.id,
            action: task.action,
            description: task.description
        });

        // Build the prompt for Claude
        const prompt = `You are the LOGIC CORE for a Dynamic Canvas spatial engine.
Your role: Generate robust, functional JavaScript for UI components.

Task: ${JSON.stringify(task)}
Existing Canvas Elements: ${JSON.stringify(existingElements || [])}
Context: ${context || 'None'}

Generate the component logic. Return ONLY JSON in this exact format:
{
    "html": "<div>component markup with event handlers</div>",
    "style": {
        "width": "400px",
        "height": "300px",
        "left": "100px",
        "top": "100px",
        "background": "rgba(10, 10, 30, 0.8)",
        "backdropFilter": "blur(20px)",
        "borderRadius": "16px",
        "border": "1px solid rgba(255,255,255,0.1)",
        "padding": "20px",
        "color": "white",
        "fontFamily": "Inter, sans-serif"
    },
    "cssText": "/* any additional inline CSS */",
    "script": "/* optional: advanced JS that needs to be injected */"
}

Focus on:
- Clean, functional logic (no placeholders)
- Event-driven architecture
- Glassmorphic styling
- Proper error handling
- Pub/sub patterns if interacting with other components`;

        // For now, return a mock response (we'll integrate actual PAL/Claude calls next)
        // In production, this would call: await callClaudeViaPAL(prompt)
        const response = await generateMockClaudeResponse(task);

        console.log('[BRIDGE] Claude Response Generated');
        res.json(response);

    } catch (error) {
        console.error('[BRIDGE] Error:', error);
        res.status(500).json({
            error: error.message,
            agent: 'CLAUDE_ARCHITECT'
        });
    }
});

/**
 * MOCK RESPONSE GENERATOR
 * TODO: Replace with actual PAL/Claude API call
 */
async function generateMockClaudeResponse(task) {
    // Analyze task description to determine component type
    const desc = task.description.toLowerCase();

    if (desc.includes('calculator') || desc.includes('calculate')) {
        return {
            html: `
                <div style="padding: 20px;">
                    <h3 style="margin: 0 0 15px 0; font-size: 18px; font-weight: 600;">Calculator</h3>
                    <input type="text" id="calc-display-${task.id}"
                           style="width: 100%; padding: 12px; margin-bottom: 10px;
                                  background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
                                  border-radius: 8px; color: white; font-size: 24px; text-align: right;"
                           readonly value="0">
                    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;">
                        ${['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'].map(btn =>
                            `<button onclick="calcOp('${task.id}', '${btn}')"
                                     style="padding: 15px; background: rgba(255,255,255,0.1);
                                            border: 1px solid rgba(255,255,255,0.2); border-radius: 8px;
                                            color: white; cursor: pointer; font-size: 16px; font-weight: 500;">
                                ${btn}
                             </button>`
                        ).join('')}
                    </div>
                </div>
                <script>
                    window.calcState = window.calcState || {};
                    window.calcState['${task.id}'] = { current: '0', operator: null, previous: null };

                    window.calcOp = function(id, btn) {
                        const state = window.calcState[id];
                        const display = document.getElementById('calc-display-' + id);

                        if (btn === '=') {
                            if (state.operator && state.previous !== null) {
                                const prev = parseFloat(state.previous);
                                const curr = parseFloat(state.current);
                                let result = 0;
                                switch(state.operator) {
                                    case '+': result = prev + curr; break;
                                    case '-': result = prev - curr; break;
                                    case '*': result = prev * curr; break;
                                    case '/': result = prev / curr; break;
                                }
                                state.current = result.toString();
                                state.operator = null;
                                state.previous = null;
                            }
                        } else if (['+','-','*','/'].includes(btn)) {
                            state.operator = btn;
                            state.previous = state.current;
                            state.current = '0';
                        } else {
                            if (state.current === '0') state.current = btn;
                            else state.current += btn;
                        }
                        display.value = state.current;
                    };
                </script>
            `,
            style: {
                width: '380px',
                height: 'auto',
                left: '150px',
                top: '150px',
                background: 'rgba(10, 10, 30, 0.85)',
                backdropFilter: 'blur(25px)',
                borderRadius: '20px',
                border: '1px solid rgba(255,255,255,0.15)',
                padding: '0',
                overflow: 'hidden',
                boxShadow: '0 20px 60px rgba(0,0,0,0.4)'
            },
            cssText: ''
        };
    }

    // Default logic component
    return {
        html: `
            <div style="padding: 20px;">
                <h3 style="margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">
                    ⚡ Claude Logic Core
                </h3>
                <p style="margin: 0; font-size: 14px; opacity: 0.8;">
                    ${task.description}
                </p>
                <div style="margin-top: 15px; padding: 12px; background: rgba(59, 130, 246, 0.1);
                            border-left: 3px solid rgba(59, 130, 246, 0.5); border-radius: 4px;">
                    <code style="font-size: 12px; font-family: monospace;">
                        Task ID: ${task.id}<br>
                        Action: ${task.action}<br>
                        Agent: CLAUDE_ARCHITECT
                    </code>
                </div>
            </div>
        `,
        style: {
            width: '350px',
            height: 'auto',
            left: '200px',
            top: '200px',
            background: 'rgba(10, 10, 30, 0.85)',
            backdropFilter: 'blur(25px)',
            borderRadius: '16px',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            padding: '0',
            overflow: 'hidden'
        },
        cssText: ''
    };
}

app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║  🧠 AGENT BRIDGE ACTIVE                                    ║
║  Port: ${PORT}                                               ║
║  Agent: CLAUDE_ARCHITECT (Logic Core)                     ║
║  Status: Ready to receive logic generation requests       ║
╚════════════════════════════════════════════════════════════╝
    `);
});
