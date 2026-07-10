# BridgeSpace UI/UX & Responsive Terminal Workspace Engine: Autonomous Agent Implementation Guide

This document defines the complete structural, interface-level, and architectural requirements for building a highly responsive, high-velocity "vibe coding" desktop application. 

This guide focuses strictly on the application’s **frontend user interface (UI), user experience (UX), workspace state management, and real-time terminal/PTY multiplexing engine** [1, 2, 5]. It omits structural software lifecycle processes (such as formal code reviews) to prioritize an exceptionally clean, responsive, and customizable developer sandbox [1, 2].

---

## 1. Visual & Layout Philosophy

The application's interface must prioritize visual hierarchy, speed, and immediate context awareness [1]. The design is heavily dark-themed, using flat backgrounds, sharp boundaries, and highly visible contextual outlines [1, 3].

```
+----------------------------------------------------------------------------------+
| TITLE BAR (File, Edit, View, Window, Help)                          Window Controls |
+-------------+--------------------------------------------------------------------+
| WORKSPACES  | WORKSPACE PANES GRID (e.g., "BridgeMind" Directory)                |
|             |                                                                    |
| [BridgeMind]| +---------------------+ +--------------------+ +-----------------+ |
|   (6)     x | | Eve  [Claude Code]  | | Otto [Claude Code] | | Ivy [Claude]    | |
|             | |                     | |                    | |                 | |
| [Vibecademy]| |  (ACTIVE AMBER)     | |                    | |                 | |
|   (6)     x | |                     | |                    | |                 | |
|             | | prompt>             | | prompt>            | | prompt>         | |
| [BridgeBench| +---------------------+ +--------------------+ +-----------------+ |
|   (7)     x |                                                                    |
|             | +---------------------+ +--------------------+ +-----------------+ |
| [Mind Dev]  | | Cleo [Claude Code]  | | Dara [Claude Code] | | Cy [Claude]     | |
|   (6)     x | |                     | |                    | |                 | |
|             | |                     | |                    | |                 | |
|             | | prompt>             | | prompt>            | | prompt>         | |
| [VoiceWave] | +---------------------+ +--------------------+ +-----------------+ |
+-------------+--------------------------------------------------------------------+
| FOOTER STATUS BAR (Terminal Status, Global Theme, System Connection)            |
+----------------------------------------------------------------------------------+
```

### 1.1 The Workspace Sidebar
*   **Dimensionality and Docking:** A permanent, collapsible left-hand vertical navigation sidebar dedicated exclusively to managing parallel projects and sandboxes [1].
*   **The Workspace Item Component:** Each workspace in the list is rendered as a clean, rounded-corner tab showing [1]:
    *   **Workspace Icon:** A minimalist folder or directory icon representing the local folder path [1].
    *   **Workspace Name:** Bold, readable text based on the directory root (e.g., `BridgeMind`, `Vibecademy`, `BridgeBench`) [1, 2, 3].
    *   **Active Terminals Badge:** A small, circular, color-coded badge containing the number of active terminal panels running within that specific workspace (e.g., a green circular badge containing the digit `6` or `7`) [1, 2, 3].
    *   **Close Action:** A small "x" button on hover that terminates all processes associated with that workspace and removes it from memory [1, 2, 3].
*   **Active Selection Feedback:** The currently active workspace tab must feature an explicit, glowing left-border indicator or a colored neon outline [1, 2, 3]. This visually distinguishes it from inactive workspaces [1].

### 1.2 The Responsive Multi-Pane Grid Engine
*   **Masonry and Grid Flexibility:** The workspace panel must render a fully fluid, auto-calculating CSS grid layout [1]. As terminals are added or removed, the grid dynamically redistributes space [1].
*   **Dynamic Panel Scaling:** Spawning two terminals splits the viewport vertically (50/50) [1]. Spawning four shifts to a 2x2 grid [1]. Spawning six creates a 3x2 grid, maintaining sub-second rendering updates and layout re-calculations [1].
*   **Drag-to-Resize Handles:** Thin, invisible gutters between each terminal pane must allow the developer to manually drag borders, resizing neighboring panels in real time [1].
*   **Focus-State Highlighting (Amber/Orange Outline):** The currently selected terminal panel must have a distinct colored border (e.g., `#FF8C00` Amber/Orange) [1, 3]. This guides the developer's eye to where keyboard inputs or voice directions are directed [1]. All unfocused panels must have a neutral, dark gray border to reduce visual noise [1].

---

## 2. Workspace Lifecycle & State Sync Engine

Workspaces are completely isolated sandboxes [1]. The state engine must manage creation, persistence, directory bindings, and notification dispatching across these sandboxes [1].

### 2.1 Directory Binding and Sandboxing
*   **Explicit Path Mapping:** When creating a workspace, the user assigns it to a specific local directory (e.g., `~/Desktop/bridgemind/bridge-bench`) [1, 2]. 
*   **Directory Isolation:** All terminal shells spawned under a workspace must automatically execute within its mapped root path [1].
*   **Asset Sharing Boundary:** Agents working within a workspace have access to its bound directory tree [1]. This prevents them from interacting with, reading, or modifying files in other active workspaces [1].

### 2.2 Serialization and Workspace Recovery
*   **Session State Store:** The application must maintain a lightweight local JSON database that continuously serializes the current UI configuration [1]. This ensures state persistence in case of application restarts [1].
*   **Serialized Metadata Fields:** For every workspace, the system must save:
    *   The bound directory path [1].
    *   The grid configuration (number of panels, custom resize coordinate offsets) [1].
    *   Each panel’s assigned agent, its prompt history, and its active file target [1, 3].
*   **One-Click Rehydration:** Launching the application must immediately read this session database, re-compile the terminal layout, re-spawn all background processes, and restore the UI state [1].

### 2.3 Cross-Workspace Status Badges
*   **Passive Badge Counting:** The active terminals badge in the sidebar acts as a notification hub [1, 2, 3].
*   **Active State Tracking:** If an agent in an inactive workspace finishes a task (e.g., compiles code or runs a build), the badge’s background color changes (e.g., from dull green to active green or blue), accompanied by a pulsing visual effect [1].

---

## 3. Terminal Multiplexing & Low-Latency Rendering

To support the real-time execution of unlimited parallel agents, the backend must use a low-overhead, native terminal virtualization layer [1, 5].

```
+--------------------------------------------------------------------+
|                       LOCAL RUNTIME ENGINE                         |
|                                                                    |
|  +--------------------+  +--------------------+  +--------------+  |
|  |   PTY Process 1    |  |   PTY Process 2    |  | PTY Process  |  |
|  | (Eve / Bash Shell) |  | (Otto / Zsh Shell) |  |   ... etc    |  |
|  +---------+----------+  +---------+----------+  +------+-------+  |
|            |                       |                    |          |
|            +-----------------------+--------------------+          |
|                                    |                               |
|                                    v IPC / Local WebSocket         |
|  +---------------------------------+----------------------------+  |
|  |                     CLIENT MULTIPLEXER ENGINE                |  |
|  |                                                              |  |
|  |   Maps output streams to the respective xterm.js views     |  |
|  +---------------------------------+----------------------------+  |
+------------------------------------+-------------------------------+
                                     |
                                     v Real-Time Render
+------------------------------------+-------------------------------+
|                       WORKSPACE CLIENT UI                          |
|  +--------------------+  +--------------------+  +--------------+  |
|  |   Terminal Pane    |  |   Terminal Pane    |  |  Term Pane   |  |
|  |       "Eve"        |  |       "Otto"       |  |   "Ivy"      |  |
|  +--------------------+  +--------------------+  +--------------+  |
+--------------------------------------------------------------------+
```

### 3.1 PTY (Pseudo-Terminal) Multiplexing
*   **Isolated PTY Instances:** The desktop backend (Tauri/Electron) must spawn isolated virtual shell sessions (using `node-pty` or similar native execution libraries) on the host machine [1, 5].
*   **Process Spawning Lifecycle:** When the user clicks "+" to add a terminal to a grid, the multiplexer spawns a new native PTY instance bound to the workspace's target directory [1].
*   **Minimal Overhead Execution:** Spawning multiple terminals (10+) must not degrade UI thread performance [1]. This is achieved by running the PTY instances on native background threads and transmitting output via local Unix sockets or WebSockets [1, 5].

### 3.2 Frontend Render Pipeline (xterm.js integration)
*   **Immediate Output Rendering:** The client UI renders each terminal stream using a highly optimized, hardware-accelerated terminal library (such as xterm.js) [1, 5].
*   **Memory Buffer Management:** The terminal panels must maintain a scrollback memory buffer (e.g., restricted to 2,000 lines of console output) to prevent memory leakages when parallel terminal outputs are streaming constantly [1].

---

## 4. Anatomy of an Agent Terminal Frame

The grid layout's terminal panels are not standard black CLI boxes [1]. Each panel is built with custom controls designed to keep the developer in the flow [1].

```
+-------------------------------------------------------------------+
|  Eve  [Claude Code]                                  ... [ ] [x]  | <-- Header Bar
+-------------------------------------------------------------------+
|  (Retro Invader Icon)                                             |
|  Claude Code v2.1.185                                             |
|  Opus 4.8 (1M context) with high effort                           |
|  ~/Desktop/bridgemind                                             | <-- Context Metadata
|                                                                   |
|  $ npm run dev                                                    |
|  Server running on http://localhost:3000                          | <-- Terminal Stream
|  Compiled successfully.                                           |
|                                                                   |
|                                                     [high/effort] | <-- Status Badges
+-------------------------------------------------------------------+
|  Try "fix typecheck errors"                                       | <-- Input Suggestion
+-------------------------------------------------------------------+
|  @bridgebench-ui |                                                | <-- Input Command Bar
+-------------------------------------------------------------------+
|  ** auto mode on (shift+tab to cycle) - for agents                | <-- Footer Toggle
+-------------------------------------------------------------------+
```

### 4.1 Frame Header Bar
*   **Custom Name Label:** Displays a friendly, personified name for that panel’s agent (e.g., `Eve`, `Mia`, `Otto`, `Nell`) [1, 3]. This humanizes the parallel workflow [1].
*   **Agent Window Controls:** Includes buttons for [1]:
    *   **Options Menu (triple dots):** Changes model parameters, clones the agent, or views historical logs [1, 2, 3].
    *   **Maximize/Minimize:** Temporarily expands that specific terminal frame to occupy the entire grid viewport, hiding the others [1, 2, 3].
    *   **Split Panel:** Spawns a sibling terminal immediately next to it [1].
    *   **Close Panel:** Safely terminates the underlying PTY process and removes the frame from the workspace [1, 2, 3].

### 4.2 Agent Status & Metadata Area
*   **The Status Robot (Invader Icon):** A custom, pixelated retro-robot icon that changes color based on the agent's current state [1, 3]:
    *   *Idle:* Solid green [1].
    *   *Thinking/Processing:* Pulsing blue or white [1].
    *   *Error/Interrupted:* Flashing amber or red [1].
*   **Model Configuration Tags:** Displays small, un-editable text tags detailing the exact LLM configuration running in that terminal frame (e.g., `Opus 4.8 (1M context) with high effort - Claude Max`) [1, 3].
*   **Current Target Directory:** Displays the current active local path where commands are running (e.g., `~/Desktop/bridgemind`) [1, 2, 3].
*   **Interactive Effort Status Indicator:** Rendered in the bottom right corner of the terminal window, showing the current computational effort level (e.g., `high / effort` or `standard`) [1, 3].

### 4.3 Interactive Input Command Bar
*   **Suggest System Placeholder:** The input box must display faded, helpful autocomplete helper suggestions (e.g., `Try "explain this codebase"`, `Try "fix lint errors"`) [1, 3]. This prompts the user with optimal commands [1].
*   **Targeting and Mention Tagging:** The text input field must parse `@` symbols to auto-suggest targets [1, 2, 3]. For example, typing `@bridgebench-ui` targets a specific frontend folder, while typing `@bridgebench` targets a backend folder [1, 2, 3]. The parser must visually highlight these tag tokens inside the text box with distinct pill backgrounds [1, 2, 3].
*   **Auto-Mode Toggles:** A footer bar below the input box must indicate the current automation state (e.g., `** auto mode on (shift+tab to cycle) - for agents`) [1, 3]. Clicking this text toggles the agent between [1]:
    *   *Manual Execution:* Staging commands and waiting for user authorization [1].
    *   *Autonomous Execution:* Allowing the agent to run sequential commands and modify files without requiring step-by-step clicks [1].

---

## 5. Voice Control Integration (BridgeVoice Engine)

To enable hands-free coding, the platform integrates voice controls directly into the UI [1, 2, 3].

### 5.1 The Visual Waveform Indicator
*   **Docked Audio Panel:** Positioned below the workspaces list in the left sidebar, a dedicated visual container houses the `BridgeVoice` interface [1, 2, 3].
*   **Active Waveform Rendering:** When recording or dictation is active, the container must render a smooth, real-time SVG waveform that animates according to the user's vocal volume [1, 2, 3].

### 5.2 Voice Command Routing
*   **Contextual Targeted Listening:** If the developer highlights a specific terminal frame (focused with an amber border), speaking a command must automatically type the transcript directly into that pane's active input bar [1].
*   **Global Command Triggering:** Spoken command parsing must detect system-level triggers:
    *   *"Hey Bridge, spawn three new Claude agents"* -> Tells the grid engine to dynamically add three terminals and split the layout [1].
    *   *"Hey Bridge, clear all workspaces"* -> Tells the workspace lifecycle engine to cleanly close all active sandboxes [1].

---

## 6. Step-by-Step Architectural Pipeline

To build this responsive, multi-terminal workspace engine, configure the autonomous agent to follow this implementation roadmap:

```
+--------------------------------------------------------------+
|                STEP-BY-STEP BUILD ROADMAP                    |
|                                                              |
|  1. Local PTY Multiplexer Gateway                            |
|     - Manage native process spawning securely.                |
|                                                              |
|  2. Real-Time IPC WebSocket Client                           |
|     - Establish fast bidirectional communication.             |
|                                                              |
|  3. Frontend Workspace UI & Grid Layout                      |
|     - Build fluid multi-terminal grids and sidebars.         |
|                                                              |
|  4. Individual Terminal Frame Components                      |
|     - Design headers, status indicators, and prompt inputs.  |
|                                                              |
|  5. Model Routing & State Sync                               |
|     - Bind LLM APIs and serialize workspace sessions.        |
+--------------------------------------------------------------+
```

### 6.1 Step 1: Local PTY Multiplexer Gateway
*   Set up a background application process (e.g., using Tauri in Rust or Go) that manages native shell execution [1, 5].
*   Ensure that spawning multiple background processes maintains low memory consumption and provides safe thread limits [1].

### 6.2 Step 2: Real-Time IPC WebSocket Client
*   Establish a local WebSocket connection between the frontend client and the background execution engine [1, 5].
*   Verify that keyboard characters typed in the frontend terminal views are securely routed to the PTY processes, and their outputs are streamed back instantly [1, 5].

### 6.3 Step 3: Frontend Workspace UI & Grid Layout
*   Implement the left-hand workspace sidebar with customizable folder badges and selection indicators [1, 2, 3].
*   Build the responsive CSS grid system that dynamically calculates pane layouts as terminals are created or removed [1].

### 6.4 Step 4: Individual Terminal Frame Components
*   Design the custom terminal header with options, maximize/minimize, and split buttons [1, 2, 3].
*   Add the pixelated invader status icon, contextual metadata labels, and suggestion indicators [1, 3].
*   Build the input bar with token parsing to support `@` targeting tags [1, 2, 3].

### 6.5 Step 5: Model Routing & State Sync
*   Bind the input bars of individual terminal panes to Major LLM API streams [1, 3].
*   Establish the local serialization engine to continuously write active layouts, paths, and configurations to the local database, ensuring robust session recovery on startup [1].

---

## 7. Operational Integrity Checklist

The autonomous agent must verify the final system against this performance checklist:

*   [ ] **Zero UI Lag:** Spawning up to twelve virtual terminal frames in a single grid must maintain high rendering performance [1].
*   [ ] **Accurate Outline Highlighting:** Selecting any terminal frame must instantly apply the amber/orange focused border and direct keyboard inputs to it [1, 3]. All other terminal borders must dim [1].
*   [ ] **Seamless Directory Binding:** Every terminal panel spawned under a specific workspace folder must initialize its process path in that exact directory [1, 2].
*   [ ] **Clean State Recovery:** Closing and launching the application must restore all active workspaces, terminal names, layouts, and directory paths [1].
*   [ ] **Responsive Grid Scaling:** Drastically resizing the application window must trigger immediate, sub-second calculations of all terminal pane heights and widths [1].