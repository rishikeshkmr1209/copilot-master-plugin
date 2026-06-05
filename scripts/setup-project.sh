#!/usr/bin/env bash
# setup-project.sh — Initialize a project to use copilot-master-plugin
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(dirname "$SCRIPT_DIR")"
PROJECT_ROOT="${1:-$(pwd)}"

echo "Setting up project: $PROJECT_ROOT"
echo "Plugin root: $PLUGIN_ROOT"

# 1. Validate we're in a git repo
if ! git -C "$PROJECT_ROOT" rev-parse --git-dir &>/dev/null; then
  echo "ERROR: $PROJECT_ROOT is not a git repository." >&2
  exit 1
fi

# 2. Create docs/artifacts directory structure
mkdir -p "$PROJECT_ROOT/docs/artifacts"
mkdir -p "$PROJECT_ROOT/docs/architecture/decisions"
echo "✅ Created docs/ structure"

# 3. Create .github/plans directory
mkdir -p "$PROJECT_ROOT/.github/plans"
echo "✅ Created .github/plans/"

# 4. Create copilot-instructions.md if it doesn't exist
INSTRUCTIONS_FILE="$PROJECT_ROOT/copilot-instructions.md"
if [ ! -f "$INSTRUCTIONS_FILE" ]; then
  cat > "$INSTRUCTIONS_FILE" << 'INSTRUCTIONS_EOF'
# <PROJECT_NAME> — Copilot Instructions

<!-- Import shared plugin instructions -->
<!-- See: https://github.com/your-org/copilot-master-plugin -->

## Project Identity

- **Service:** <!-- Fill in service name -->
- **Team:** <!-- Fill in team name -->
- **Jira Project:** <!-- Fill in Jira prefix, e.g. TICKET -->
- **Stack:** TypeScript, Node.js <!-- Fill in additional stack details -->
- **AWS Region:** <!-- Loaded from env — do NOT hardcode -->

## Project-Specific Notes

<!-- Add project-specific conventions, constraints, and discoveries here -->
INSTRUCTIONS_EOF
  echo "✅ Created copilot-instructions.md (fill in project identity)"
else
  echo "ℹ️  copilot-instructions.md already exists — skipped"
fi

# 5. Create .vscode/mcp.json if it doesn't exist
MCP_FILE="$PROJECT_ROOT/.vscode/mcp.json"
mkdir -p "$PROJECT_ROOT/.vscode"
if [ ! -f "$MCP_FILE" ]; then
  cat > "$MCP_FILE" << 'MCP_EOF'
{
  "servers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"],
      "description": "Browser automation via accessibility snapshots",
      "disabled": false
    }
  }
}
MCP_EOF
  echo "✅ Created .vscode/mcp.json"
else
  echo "ℹ️  .vscode/mcp.json already exists — skipped"
fi

# 6. Update .gitignore
GITIGNORE="$PROJECT_ROOT/.gitignore"
touch "$GITIGNORE"

add_gitignore() {
  local entry="$1"
  if ! grep -qxF "$entry" "$GITIGNORE" 2>/dev/null; then
    echo "$entry" >> "$GITIGNORE"
  fi
}

add_gitignore "node_modules/"
add_gitignore "dist/"
add_gitignore ".env"
add_gitignore ".env.local"
add_gitignore ".env.*.local"
add_gitignore "docs/artifacts/*/.state/"
add_gitignore "coverage/"
add_gitignore "*.js.map"
echo "✅ Updated .gitignore"

# 7. Check for forbidden patterns
echo ""
echo "Checking for forbidden patterns..."

FOUND_ISSUES=0

# Check for .claude/ directory
if [ -d "$PROJECT_ROOT/.claude" ]; then
  echo "⚠️  WARNING: .claude/ directory found — this project may have been a Claude Code project."
  echo "   Consider removing it: trash .claude/"
  FOUND_ISSUES=1
fi

# Check for CLAUDE.md
if [ -f "$PROJECT_ROOT/CLAUDE.md" ]; then
  echo "⚠️  WARNING: CLAUDE.md found — migrate content to copilot-instructions.md"
  FOUND_ISSUES=1
fi

# Check for .py files in hooks/
if find "$PROJECT_ROOT/hooks" -name "*.py" -maxdepth 1 2>/dev/null | grep -q .; then
  echo "⚠️  WARNING: Python hook files found in hooks/ — convert to TypeScript"
  FOUND_ISSUES=1
fi

if [ "$FOUND_ISSUES" -eq 0 ]; then
  echo "✅ No forbidden patterns found"
fi

echo ""
echo "Setup complete! Next steps:"
echo "  1. Edit copilot-instructions.md — fill in project identity"
echo "  2. Run: npm install (in $PLUGIN_ROOT)"
echo "  3. Run: npm run validate (validates all skills)"
echo "  4. Open VS Code with GitHub Copilot extension enabled"
