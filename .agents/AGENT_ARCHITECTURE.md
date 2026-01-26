# Agent Orchestration Architecture

> **Version:** 2.0  
> **Last Updated:** 2026-01-25  
> **Purpose:** Define the multi-agent collaboration model for SOFT-CREAM-ERB-SYS

---

## 1. The Triad Model

```mermaid
graph TD
    A[Antigravity Agent] -->|Strategy & Deep Edits| D[Project Files]
    A -->|Dispatches Workflow| B(Inbox)
    B -->|Reads| C[PowerShell Runner]
    C -->|Executes| E[Gemini CLI]
    C -->|Updates| F[context.json]
    F -->|Reloads Context| A
    H[Code Assist] -.->|Tactical Autocomplete| D
```

| Tool | Role | Contract |
|------|------|----------|
| **Antigravity** | Pilot / Architect | Handles complexity, designs systems, manages state |
| **Gemini CLI** | Heavy Lifter | Batch analysis, documentation, audits |
| **Code Assist** | Sniper | Real-time autocomplete, inline refactors |

---

## 2. Directory Structure

```
.agents/
├── AGENT_ARCHITECTURE.md     # This file
├── memory/
│   ├── context.json          # Machine state (constraints, tasks)
│   ├── decisions.md          # Architectural log
│   └── constraints.yaml      # Human veto rules
└── orchestrator/
    ├── inbox/                # Pending CLI tasks
    ├── outbox/               # Completed results
    ├── archive/              # Historical tasks
    ├── runner.ps1           # Workflow engine
    ├── state.json           # Lock state
    └── dashboard.md         # Live status
```

---

## 3. Workflow Lifecycle

1. **Antigravity** creates `CMD_*.json` in `inbox/`
2. **Runner.ps1** picks up task, calls Gemini CLI
3. **CLI** executes steps, writes to `outbox/*.result.json`
4. **Antigravity** reads result, updates `memory/context.json`

---

## 4. Selective Review Thresholds

| Trigger | Action |
|---------|--------|
| >3 files changed | Dispatch CLI Review |
| Schema touch | **Mandatory** CLI Audit |
| New service file | Dispatch CLI Review |
| Enum modification | **Mandatory** Full Audit |

---

## 5. Context Loading Protocol

**At Task Start:**
1. Read `memory/context.json`
2. Read `memory/constraints.yaml`
3. Check pending tasks

**At Task End:**
1. Update `context.json` with changes
2. Add to `recentChanges` array
3. Clear completed `pendingTasks`

---

## 6. Human Veto Power

The file `memory/constraints.yaml` is **human-owned**.

Agents can READ but never WRITE to constraints without explicit human approval.

Example constraint:
```yaml
- id: "RULE_001"
  name: "Enum Validation Required"
  severity: critical
```
