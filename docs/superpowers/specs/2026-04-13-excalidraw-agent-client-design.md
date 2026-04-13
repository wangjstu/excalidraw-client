# Excalidraw Agent Client - Design Spec

## Overview

A local Electron desktop client that combines Excalidraw drawing with AI assistance. Users can draw manually on the canvas and use natural language to ask AI to generate, modify, or explain diagrams. Supports multiple LLM providers, conversation history, and diagram version snapshots.

## Architecture

### Two-process model (Electron)

**Main Process:**
- LLM Router: unified interface for OpenAI / Anthropic / Ollama APIs
- SQLite database: conversations, messages, model config
- File manager: `.excalidraw` snapshots stored in `~/.excalidraw-agent/`

**Renderer Process (React + Vite):**
- Left: collapsible chat panel (~30% width)
- Right: Excalidraw canvas (main editor)
- Top toolbar: session management, model selector, settings
- History panel: session list + per-session diagram version timeline

### AI ↔ Canvas Interaction

1. User describes intent in chat
2. Main process sends current canvas state + user message to LLM
3. LLM returns structured JSON commands (create/update/delete elements)
4. Renderer applies commands to Excalidraw canvas
5. Canvas state auto-saved as version snapshot

Users can also manually edit the canvas, then ask AI to refine the current state.

### LLM Response Format

AI returns JSON with operations array:
```json
{
  "message": "Human-readable explanation",
  "operations": [
    { "action": "create", "elements": [...] },
    { "action": "update", "elementId": "xxx", "props": {...} },
    { "action": "delete", "elementIds": ["xxx"] }
  ]
}
```

## Tech Stack

| Module | Technology |
|--------|-----------|
| Desktop | Electron + electron-builder |
| Frontend | React 18 + TypeScript + Vite |
| Canvas | @excalidraw/excalidraw |
| State | Zustand |
| Database | better-sqlite3 |
| Styling | Tailwind CSS |
| LLM SDK | openai (compatible with multiple providers) |

## Data Model

### SQLite Tables

**sessions**: id, title, created_at, updated_at
**messages**: id, session_id, role (user/assistant/system), content, created_at
**settings**: key, value (JSON string)

### File System

```
~/.excalidraw-agent/
  snapshots/
    {session_id}/
      v1.excalidraw
      v2.excalidraw
      ...
```

## Key Features

1. **Model Selection**: Settings page to configure provider (OpenAI/Anthropic/Ollama), API key, model name, base URL
2. **Conversation History**: Session list in sidebar, full message history per session
3. **Diagram Versioning**: Auto-snapshot on AI modifications, manual snapshot, version timeline with restore
4. **Import/Export**: Open and save `.excalidraw` files
5. **Canvas-AI Sync**: Send current canvas to AI for context-aware modifications

## Project Structure

```
excalidraw-agent/
  electron/
    main.ts              # Electron main process
    preload.ts           # Context bridge
    ipc/
      llm.ts             # LLM API routing
      db.ts              # SQLite operations
      files.ts           # File system operations
  src/
    App.tsx
    components/
      ChatPanel/         # Chat sidebar
      Canvas/            # Excalidraw wrapper
      Settings/          # Model config
      History/           # Session & version history
    stores/
      chatStore.ts       # Zustand chat state
      canvasStore.ts     # Zustand canvas state
      settingsStore.ts   # Zustand settings state
    services/
      llmParser.ts       # Parse AI response to canvas ops
    types/
      index.ts           # Shared types
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  electron-builder.yml
```
