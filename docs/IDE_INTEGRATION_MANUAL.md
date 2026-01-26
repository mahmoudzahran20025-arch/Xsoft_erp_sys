# 🛠️ IDE Integration Repair Guide

You requested to restore the full IDE capabilities. Since the automated installer cannot access the UI marketplace, you must perform this one-time manual setup.

## 1. Clean Slate Verification (Already Done)
✅ Old extension deleted.
✅ Paths verified clean.

## 2. Manual Installation (Required)
The CLI cannot "click" the install button for you. You must do this:

1.  **Open Extensions Sidebar** in Antigravity/VS Code (`Ctrl+Shift+X`).
2.  **Search** for: `Gemini CLI Companion`.
3.  **Click Install**.
    *   *Note:* Ensure the publisher is **Google**.

## 3. Activation
Once installed, run this command in your terminal:
```bash
gemini /ide enable
```

## 4. Verification
Run this to confirm the connection:
```bash
gemini /ide status
```

**Why this is necessary:**
The error `Error during discovery for MCP server 'companion'` appears because the CLI is looking for this specific extension to be active. Installing it solves the root cause.
