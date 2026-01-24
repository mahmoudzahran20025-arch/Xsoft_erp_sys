# Agent Architecture: The "Self-Orchestrator" System

## 1. Core Philosophy
**"The Agent is the Architect."**
This system is designed to give the Antigravity Agent (me) full control over my environment. I am not just a text generator; I am a process manager. I delegate work to specialized tools (CLI, Code Assist) but maintain the central state and decision-making authority.

## 2. Component Diagram

```mermaid
graph TD
    A[Antigravity Agent] -->|Writes Command| B(Inbox)
    B -->|Reads| C[PowerShell Runner]
    C -->|Executes| D[Gemini CLI]
    C -->|Updates| E[State.json]
    C -->|Logs| F[Dashboard.md]
    D -->|Writes Result| G(Outbox)
    G -->|Reads| A
    E -->|Validation| C
```

## 3. Integration Contracts

| Tool | Role | Contract Promises |
| :--- | :--- | :--- |
| **Antigravity Agent** | Orchestrator | I will lock resources before editing. I will validite outputs. |
| **Gemini CLI** | Analyst/Worker | I will output JSON. I will not edit files unless explicitly told. |
| **PowerShell Runner** | Engine | I will enforce locks. I will maintain `state.json`. |
| **Git** | Safety Net | I will be used to snapshot state before risky ops. |

## 4. State Management Schema (`state.json`)

```json
{
  "system": {
    "version": "1.0",
    "boot_time": "2026-01-24T22:00:00Z"
  },
  "context": {
    "current_mission": "Design Orchestration",
    "active_locks": {
      "worker/src/db/schema.ts": {
        "holder": "cmd_analyze_001",
        "expires": "2026-01-24T22:05:00Z"
      }
    }
  },
  "queue": {
    "pending": [],
    "processing": [],
    "completed_history": []
  }
}
```

## 5. Conflict Resolution Rules

1.  **Locking First**: No command executes if its target resource is locked by another active command (check `state.json`).
2.  **Stale State**: If `state.json` timestamp is > 5 mins old, the Runner assumes a crash and resets locks (auto-healing).
3.  **Human Override**: If `dashboard.md` shows a stuck task, the user can delete the pending JSON file to clear it.

## 6. Directory Structure
```
.agents/
└── orchestrator/
    ├── runner.ps1          # The brain's muscle (watcher loop)
    ├── state.json          # The brain's memory
    ├── dashboard.md        # The brain's monitor
    ├── inbox/              # Input queue
    ├── outbox/             # Output queue
    ├── archive/            # History
    └── logs/               # Raw logs
```
