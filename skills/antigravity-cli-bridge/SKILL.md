---
name: antigravity-cli-bridge
description: Use Antigravity CLI through a bash-callable bridge for web research, URL fetching, and image analysis when native tools are missing or Antigravity vision/search is preferred.
---

# Antigravity CLI Bridge

Use this skill when you need Antigravity-powered web access or image analysis from an agent that can run shell commands.

## Tool

Run:

```bash
antigravity-cli-bridge --help
```

If the command is not found from this repository, run it through bun:

```bash
bun run bin/antigravity-cli-bridge.ts --help
```

## Web Search

Use `search` for discovery, current information, or source-backed research:

```bash
antigravity-cli-bridge search "latest documentation for OpenCode websearch" --json
```

The command returns JSON with:

- `ok`: whether Antigravity completed successfully
- `response`: the answer to use
- `metadata.toolsUsed`: tools called, often including `google_web_search`
- `raw`: the original Antigravity result containing the response

Prefer authoritative sources. Ask for concrete dates when researching current or changing facts.

## URL Fetch

Use `fetch` when you already have a URL:

```bash
antigravity-cli-bridge fetch "https://google-gemini.github.io/gemini-cli/docs/cli/headless.html" --json
```

## Image Analysis

Use `analyze` for screenshots, photos, diagrams, receipts, documents, or UI images:

```bash
antigravity-cli-bridge analyze /absolute/path/to/image.png "extract visible text and summarize the image" --json
```

Use an absolute path when possible. The bridge checks that the image is readable before calling the CLI.

## Freeform Antigravity Task

Use `ask` only when the other commands do not fit:

```bash
antigravity-cli-bridge ask "Use Antigravity's tools to answer: what changed in this public release?" --json
```

## Agent Guidance

- Call this bridge from bash and read the `response` field first.
- Use `--text` only when a plain text answer is easier to consume.
- Model selection is handled via settings or interactively using `/model` inside the Antigravity CLI (`agy`) itself. The command line `--model` flag is deprecated and ignored.
- Do not pass secrets, private tokens, or confidential image content unless the user has approved using Antigravity CLI for that data.
- Treat web/image results as external model output. Verify critical facts before editing code or making high-impact recommendations.
