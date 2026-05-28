# antigravity-cli-bridge

Agent-friendly CLI bridge for the installed Google Antigravity CLI.

The bridge is intentionally small: Pi, OpenCode, Codex, or any other shell-capable agent can call it from bash to get Antigravity-powered web search, URL fetching, and image analysis. It uses Antigravity CLI non-interactive mode, so it reuses your existing `agy` authentication and configuration.

## Install

From this repository:

```bash
bun install
```

Or use without installation:

```bash
bun run bin/antigravity-cli-bridge.ts --help
```

Requirements:

- [Bun](https://bun.sh) 1.0+
- Google Antigravity CLI installed and authenticated (`agy --version`)

## Usage

```bash
antigravity-cli-bridge search "latest OpenCode websearch docs"
antigravity-cli-bridge fetch "https://google-gemini.github.io/gemini-cli/docs/cli/headless.html"
antigravity-cli-bridge analyze /path/to/image.png "extract all visible text"
antigravity-cli-bridge ask "Use Antigravity tools to answer this task"
```

The default output is structured JSON:

```json
{
  "ok": true,
  "command": "search",
  "input": "latest OpenCode websearch docs",
  "response": "...",
  "error": null,
  "metadata": {
    "modelNames": [],
    "toolCalls": 0,
    "toolsUsed": [],
    "prompt": "..."
  },
  "raw": {
    "response": "..."
  }
}
```

Use `--text` to print only the answer.

## Options

```bash
antigravity-cli-bridge analyze ./photo.jpg "describe it" --timeout-ms 240000
antigravity-cli-bridge fetch "https://example.com" --instruction "Return bullet points with dates."
```

Note: The `--model` flag is deprecated because model selection is managed inside the Antigravity CLI settings or TUI (using `/model <name>`). Passing `--model` will issue a warning and be ignored.

Environment variables:

- `ANTIGRAVITY_CLI_BRIDGE_BIN`: Antigravity binary path, default `agy` (falls back to `GEMINI_CLI_BRIDGE_GEMINI_BIN` if defined)
- `ANTIGRAVITY_CLI_BRIDGE_TIMEOUT_MS`: default timeout, default `120000` (falls back to `GEMINI_CLI_BRIDGE_TIMEOUT_MS` if defined)

## Agent Skill

A reusable skill file is included at:

```bash
skills/antigravity-cli-bridge/SKILL.md
```

Print the path with:

```bash
antigravity-cli-bridge skill-path
```

For Pi, place or symlink the skill under a Pi skills directory. For OpenCode or Codex-style agents, load the `SKILL.md` content as an agent skill/instruction.

## Notes

The bridge runs:

```bash
agy --prompt "..." --dangerously-skip-permissions --print-timeout "120s"
```

This allows the Antigravity CLI to run prompts in non-interactive print mode while auto-approving tool actions. Do not pass secrets or private images unless you are comfortable sending that content through the CLI.

## License

MIT
