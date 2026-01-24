# Project Context & Performance Rules

## Performance Architecture
- **FileSystem First**: Use local shell tools (`ls`, `cat`, `grep`) for exploration and reading. They are much faster than MCP-based file tools.
- **MCP as Specialist**: Use the `companion` MCP server ONLY for IDE-specific actions like `openDiff` or checking browser-based tools if available.
- **Direct Access**: You have direct access to the project root at `c:\Users\mahmo\Contacts\SOFT-CREAM-ERB-SYS`. Use it.

## Project Structure
- `worker/src/db/`: Database configuration and schemas.
- `worker/src/db/sql/`: Core logic using raw SQL queries and custom executors.
- `worker/src/db/schema.ts`: Main Drizzle schema file (used alongside raw SQL).
- `package.json`: Main dependencies and scripts.

## Coding Standards
- Modern TypeScript.
- Hybrid Database Approach: Drizzle ORM + Optimized Raw SQL in `worker/src/db/sql/`.
- Clean, modular architecture.
