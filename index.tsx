
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI } from '@google/genai';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';

import { generateId } from './utils';
import DottedGlowBackground from './components/DottedGlowBackground';
import { 
    ThinkingIcon, 
    SparklesIcon, 
    ArrowUpIcon,
    GridIcon,
    CodeIcon
} from './components/Icons';

/**
 * THE KERNEL RUNTIME
 * This is the 'Agent' that lives inside the iframe.
 * it manages the 'Spatial DOM' and handles differential updates.
 */
const KERNEL_RUNTIME = `
<!DOCTYPE html>
<html>
<head>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@100;300;400;600&display=swap" rel="stylesheet">
    <style>
        body { margin: 0; padding: 0; overflow: hidden; background: transparent; color: white; font-family: 'Inter', sans-serif; height: 100vh; width: 100vw; }
        #canvas { position: relative; width: 100%; height: 100%; }
        .spatial-element { 
            position: absolute; 
            cursor: grab; 
            transition: transform 0.3s cubic-bezier(0.2, 1, 0.2, 1), opacity 0.4s ease, border-color 0.2s;
            user-select: none;
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px;
            overflow: hidden;
            box-sizing: border-box;
        }
        .spatial-element:active { cursor: grabbing; transform: scale(0.98); }
        .spatial-element.entering { opacity: 0; transform: translateY(20px) scale(0.95); }
        .spatial-element.active { opacity: 1; transform: translateY(0) scale(1); }
        .ghost { opacity: 0.5; pointer-events: none; }
    </style>
</head>
<body>
    <div id="canvas"></div>
    <script>
        const canvas = document.getElementById('canvas');
        let activeEl = null;
        let offset = { x: 0, y: 0 };

        window.addEventListener('message', (event) => {
            const { type, payload } = event.data;
            
            if (type === 'PATCH') {
                applyPatch(payload);
            } else if (type === 'RESET') {
                canvas.innerHTML = '';
                if (payload.theme) document.body.style.cssText = payload.theme;
            }
        });

        function applyPatch(patch) {
            const { id, action, html, style, cssText } = patch;
            let el = document.getElementById(id);

            if (action === 'REMOVE' && el) {
                el.style.opacity = '0';
                el.style.transform = 'scale(0.8)';
                setTimeout(() => el.remove(), 400);
                return;
            }

            if (!el) {
                el = document.createElement('div');
                el.id = id;
                el.className = 'spatial-element entering';
                el.setAttribute('data-spatial', 'true');
                canvas.appendChild(el);
                // Trigger entry animation
                requestAnimationFrame(() => el.classList.add('active'));
            }

            if (html) el.innerHTML = html;
            if (cssText) el.style.cssText += cssText;
            if (style) {
                Object.keys(style).forEach(key => el.style[key] = style[key]);
            }
        }

        // Drag Logic
        document.addEventListener('mousedown', e => {
            const target = e.target.closest('.spatial-element');
            if (target) {
                activeEl = target;
                target.style.zIndex = 10000;
                const rect = target.getBoundingClientRect();
                offset.x = e.clientX - rect.left;
                offset.y = e.clientY - rect.top;
            }
        });

        document.addEventListener('mousemove', e => {
            if (activeEl) {
                activeEl.style.left = (e.clientX - offset.x) + 'px';
                activeEl.style.top = (e.clientY - offset.y) + 'px';
            }
        });

        document.addEventListener('mouseup', () => {
            if (activeEl) {
                activeEl.style.zIndex = 1000;
                activeEl = null;
            }
        });
    </script>
</body>
</html>
`;

function App() {
  const [history, setHistory] = useState<any[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [devMode, setDevMode] = useState(false);
  const [attractMode, setAttractMode] = useState(false);
  const [systemLogs, setSystemLogs] = useState<string[]>([]);

  const canvasRef = useRef<HTMLIFrameElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const log = (msg: string) => {
      console.log(`[KERNEL] ${msg}`);
      setSystemLogs(prev => [msg, ...prev].slice(0, 50));
  };

  // WebSocket server for MCP remote control with auto-reconnect
  useEffect(() => {
    let reconnectTimer: NodeJS.Timeout;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 10;
    const RECONNECT_DELAY = 2000;

    function connectWebSocket() {
      try {
        const ws = new WebSocket('ws://localhost:3003');
        wsRef.current = ws;

        ws.addEventListener('open', () => {
          log('MCP_REMOTE: Connected on ws://localhost:3003');
          reconnectAttempts = 0; // Reset on successful connection
        });

        ws.addEventListener('close', () => {
          log('MCP_REMOTE: Disconnected');
          wsRef.current = null;

          // Auto-reconnect with exponential backoff
          if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            const delay = RECONNECT_DELAY * Math.pow(1.5, reconnectAttempts);
            reconnectAttempts++;
            log(`MCP_REMOTE: Reconnecting in ${Math.floor(delay/1000)}s (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
            reconnectTimer = setTimeout(connectWebSocket, delay);
          } else {
            log(`MCP_REMOTE: Max reconnection attempts reached. MCP features disabled.`);
          }
        });

        ws.addEventListener('error', (error) => {
          log(`MCP_REMOTE: Connection error - ${error}`);
        });

    ws.addEventListener('message', async (event) => {
      let message: any;
      try {
        message = JSON.parse(event.data);
        log(`MCP_REMOTE: Received ${message.type}`);

        let result: any = null;

        switch (message.type) {
          case 'GET_STATE':
            result = {
              elements: history.map(h => ({
                id: h.id,
                description: h.description,
                action: h.action
              })),
              isLoading,
              attractMode,
              devMode
            };
            break;

          case 'MANIFEST':
            await handleOrchestration(message.payload.command);
            result = { success: true, command: message.payload.command };
            break;

          case 'CLEAR':
            sendToCanvas('RESET', {});
            setHistory([]);
            result = { success: true };
            break;

          case 'GET_LOGS':
            result = systemLogs.slice(0, message.payload?.limit || 20);
            break;

          case 'INSPECT':
            const element = history.find(h => h.id === message.payload.id);
            result = element || { error: 'Element not found' };
            break;

          case 'ATTRACT_MODE':
            setAttractMode(message.payload.enabled);
            result = { success: true, enabled: message.payload.enabled };
            break;

          default:
            result = { error: `Unknown command: ${message.type}` };
        }

        // Send response back to MCP server
        ws.send(JSON.stringify({ id: message.id, result }));
      } catch (error) {
        log(`MCP_ERROR: ${error instanceof Error ? error.message : 'Unknown'}`);
        if (message?.id) {
          ws.send(JSON.stringify({
            id: message.id,
            result: { error: error instanceof Error ? error.message : 'Unknown error' }
          }));
        }
      }
    });

    ws.addEventListener('close', () => {
      log('MCP_REMOTE: Disconnected');
    });

      } catch (error) {
        log(`MCP_REMOTE: WebSocket creation failed - ${error instanceof Error ? error.message : 'Unknown'}`);
      }
    }

    connectWebSocket();

    return () => {
      clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [history, isLoading, attractMode, devMode, systemLogs]);

  const sendToCanvas = (type: string, payload: any) => {
      canvasRef.current?.contentWindow?.postMessage({ type, payload }, '*');
  };

  const handleOrchestration = useCallback(async (manualPrompt?: string) => {
    const promptToUse = manualPrompt || inputValue;
    if (!promptToUse.trim() || isLoading) return;
    if (!manualPrompt) setInputValue('');

    setIsLoading(true);
    log(`ORCHESTRATOR INIT: "${promptToUse}"`);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // AGENT 1: The Orchestrator (Pro model)
        // Decides the strategy AND which agent handles each task
        const strategist = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            config: { responseMimeType: 'application/json' },
            contents: [{
                parts: [{ text: `
                    You are the MASTER ORCHESTRATOR for a Dynamic Canvas with HYBRID AI agents.
                    The canvas currently contains: ${JSON.stringify(history.map(h => h.id))}
                    User Command: "${promptToUse}"

                    AGENT CAPABILITIES:
                    - GEMINI_BUILDER: Fast visual generation, glassmorphic UI, CSS/HTML heavy, decorative
                    - CLAUDE_LOGIC: Complex JavaScript logic, state management, algorithms, event systems

                    Decide the strategy. Return JSON:
                    {
                      "strategy": "PATCH" | "GLOBAL_RESET",
                      "reasoning": "string",
                      "tasks": [
                        {
                          "id": "unique_id",
                          "action": "ADD" | "EDIT" | "REMOVE",
                          "agent": "GEMINI_BUILDER" | "CLAUDE_LOGIC",
                          "description": "precise component details"
                        }
                      ],
                      "needs_image": boolean,
                      "image_prompt": "string if needs_image is true"
                    }

                    ROUTING RULES:
                    - Visual-only tasks (buttons, panels, decorative) → GEMINI_BUILDER
                    - Logic tasks (calculators, state, interactions) → CLAUDE_LOGIC
                    - Hybrid tasks → Split into separate tasks for each agent
                ` }],
                role: "user"
            }]
        });

        const strategy = JSON.parse(strategist.text);
        log(`STRATEGY: ${strategy.strategy} - ${strategy.reasoning}`);

        if (strategy.strategy === 'GLOBAL_RESET') {
            sendToCanvas('RESET', { theme: 'background: radial-gradient(circle at center, #0a0a1a 0%, #000 100%);' });
            setHistory([]);
        }

        // AGENT 2: Nano Banana Pro (Gemini 3 Pro Image)
        // Generates high-end textures or hero assets if needed
        let heroImageUrl = '';
        if (strategy.needs_image) {
            log(`NANO_BANANA_PRO: Generating asset for "${strategy.image_prompt}"`);
            const imageResponse = await ai.models.generateContent({
                model: 'gemini-3-pro-image-preview',
                contents: { parts: [{ text: strategy.image_prompt }] }
            });
            for (const part of imageResponse.candidates[0].content.parts) {
                if (part.inlineData) {
                    heroImageUrl = `data:image/png;base64,${part.inlineData.data}`;
                    log(`ASSET_READY: Generated 1K asset`);
                }
            }
        }

        // AGENT 3 & 4: The Builder Pipeline
        // Routes to appropriate agent based on task.agent field
        for (const task of strategy.tasks) {
            const agentType = task.agent || 'GEMINI_BUILDER';
            log(`${agentType}: Executing task ${task.id} (${task.action})`);

            if (task.action === 'REMOVE') {
                sendToCanvas('PATCH', { id: task.id, action: 'REMOVE' });
                setHistory(prev => prev.filter(h => h.id !== task.id));
                continue;
            }

            let payload;

            if (agentType === 'CLAUDE_LOGIC') {
                // Route to Claude Bridge for complex logic
                log(`ROUTING to CLAUDE_ARCHITECT via bridge (localhost:3002)`);
                try {
                    const response = await fetch('http://localhost:3002/agent/logic', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            task,
                            context: promptToUse,
                            existingElements: history.map(h => ({ id: h.id, description: h.description }))
                        })
                    });

                    if (!response.ok) {
                        throw new Error(`Bridge responded with ${response.status}`);
                    }

                    payload = await response.json();
                    log(`CLAUDE_ARCHITECT: Generated logic for ${task.id}`);
                } catch (bridgeError) {
                    log(`BRIDGE_ERROR: ${bridgeError.message} - Falling back to Gemini`);
                    // Fallback to Gemini if bridge fails
                    const fallback = await ai.models.generateContent({
                        model: 'gemini-3-flash-preview',
                        contents: [{
                            parts: [{ text: `Build component: ${JSON.stringify(task)}. Return JSON with html, style, cssText.` }],
                            role: "user"
                        }],
                        config: { responseMimeType: 'application/json' }
                    });
                    payload = JSON.parse(fallback.text);
                }
            } else {
                // GEMINI_BUILDER: Visual generation (original path)
                const builder = await ai.models.generateContent({
                    model: 'gemini-3-flash-preview',
                    contents: [{
                        parts: [{ text: `
                            Build a UI component for task: ${JSON.stringify(task)}
                            Global Image Asset Available: ${heroImageUrl ? 'YES' : 'NO'}
                            Use modern Glassmorphism. Ensure interactivity.
                            Return ONLY JSON:
                            {
                                "html": "inner HTML",
                                "style": { "width": "300px", "height": "200px", "left": "50px", "top": "50px", "background": "rgba(...)", "borderRadius": "20px" },
                                "cssText": "additional raw css"
                            }
                        ` }],
                        role: "user"
                    }],
                    config: { responseMimeType: 'application/json' }
                });

                payload = JSON.parse(builder.text);
            }
            
            // If image exists and task seems appropriate, inject it
            if (heroImageUrl && task.description.toLowerCase().includes('hero')) {
                payload.html = `<div style="width:100%;height:100%;background:url(${heroImageUrl}) center/cover"></div>` + payload.html;
            }

            sendToCanvas('PATCH', { ...payload, id: task.id, action: task.action });
            setHistory(prev => {
                const existing = prev.findIndex(p => p.id === task.id);
                if (existing >= 0) {
                    const next = [...prev];
                    next[existing] = { ...task, ...payload };
                    return next;
                }
                return [...prev, { ...task, ...payload }];
            });
        }

    } catch (e) {
        log(`KERNEL PANIC: ${e instanceof Error ? e.message : 'Unknown error'}`);
    } finally {
        setIsLoading(false);
        inputRef.current?.focus();
    }
  }, [inputValue, isLoading, history]);

  // Self-Test / Attract Mode
  useEffect(() => {
    let interval: any;
    if (attractMode) {
        const triggers = [
            "Add a futuristic holographic clock",
            "Move the clock to the right and make it glowing purple",
            "Add a live data visualization panel for global energy usage",
            "Manifest a glass terminal showing system kernel logs",
            "Theme everything cyber-minimalist with neon accents",
            "Remove the clock",
            "Add a high-end hero image for a space exploration platform"
        ];
        let idx = 0;
        interval = setInterval(() => {
            if (!isLoading) {
                handleOrchestration(triggers[idx % triggers.length]);
                idx++;
            }
        }, 8000);
    }
    return () => clearInterval(interval);
  }, [attractMode, isLoading, handleOrchestration]);

  return (
    <div className={`spatial-platform ${devMode ? 'dev-active' : ''}`}>
        <DottedGlowBackground gap={50} radius={0.5} color="rgba(255,255,255,0.02)" glowColor="rgba(59,130,246,0.1)" />
        
        <header className="platform-header">
            <div className="branding">
                <div className="agent-orb"></div>
                <span>DYNAMIC_CANVAS_v3.0</span>
            </div>
            <div className="engine-status">
                <span className="status-label">ENGINE:</span>
                <span className="status-val">{isLoading ? 'ORCHESTRATING' : 'IDLE_READY'}</span>
            </div>
        </header>

        <main className="viewport-container">
            <iframe 
                ref={canvasRef}
                srcDoc={KERNEL_RUNTIME}
                title="Spatial Kernel"
                sandbox="allow-scripts allow-forms allow-modals allow-popups allow-presentation allow-same-origin"
                className="spatial-iframe"
            />
        </main>

        <div className="interaction-layer">
            <div className="orchestrator-bar">
                <div className="input-field">
                    <input 
                        ref={inputRef}
                        placeholder="Define your reality..."
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleOrchestration()}
                        disabled={isLoading}
                    />
                    {isLoading && <ThinkingIcon />}
                </div>
                <div className="controls">
                    <button className={`btn-icon ${attractMode ? 'active' : ''}`} onClick={() => setAttractMode(!attractMode)} title="Attract Mode">
                        <SparklesIcon />
                    </button>
                    <button className={`btn-icon ${devMode ? 'active' : ''}`} onClick={() => setDevMode(!devMode)} title="Kernel Inspector">
                        <CodeIcon />
                    </button>
                    <button className="btn-manifest" onClick={() => handleOrchestration()} disabled={isLoading || !inputValue.trim()}>
                        MANIFEST
                    </button>
                </div>
            </div>
        </div>

        {devMode && (
            <div className="kernel-inspector">
                <header>
                    <GridIcon />
                    <h3>SYSTEM_LATENTS</h3>
                    <button onClick={() => setDevMode(false)}>&times;</button>
                </header>
                <div className="inspector-body">
                    <div className="log-scroll">
                        {systemLogs.map((l, i) => (
                            <div key={i} className="log-entry">{l}</div>
                        ))}
                    </div>
                </div>
            </div>
        )}
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
}
