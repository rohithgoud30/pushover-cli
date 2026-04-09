# pushover-cli

An interactive terminal form that sends push notifications via the [Pushover](https://pushover.net) API. Built with TypeScript and [@clack/prompts](https://github.com/bombshell-dev/clack), using [Doppler](https://www.doppler.com) for secret management — no `.env` files.

Mirrors the web "Push a Notification" form: pick a device, sound, priority, then fill in title / message / URL.

## Features

- Interactive TUI form (device, sound, priority, title, message, URL)
- Live device + sound lists fetched from your Pushover account
- Emergency priority auto-sets required `retry` / `expire` fields
- Secrets injected at runtime by Doppler
- Strict TypeScript + ESLint (flat config, type-checked rules)
- Clean Ctrl+C cancellation
- Ships a [`pushover-send` skill](./skills/pushover-send/SKILL.md) so AI agents can send notifications non-interactively via a bundled `curl` script

## Prerequisites

- [Node.js](https://nodejs.org) 20+
- [pnpm](https://pnpm.io)
- [Doppler CLI](https://docs.doppler.com/docs/install-cli) (`brew install dopplerhq/cli/doppler` on macOS)
- A [Pushover](https://pushover.net) account with at least one registered device and one application

## Setup

```bash
git clone https://github.com/rohithgoud30/pushover-cli.git
cd pushover-cli
pnpm install
```

### Doppler

1. Create a project in Doppler (e.g. `pushover_test`) with a `dev` config.
2. Log in and link this directory:

   ```bash
   doppler login
   doppler setup
   ```

3. Add your Pushover credentials as secrets:

   ```bash
   doppler secrets set PUSHOVER_TOKEN   # app token from https://pushover.net/apps
   doppler secrets set PUSHOVER_USER    # user key from https://pushover.net dashboard
   ```

> `PUSHOVER_TOKEN` is the **application** token. `PUSHOVER_USER` is your **user** key. They look similar — don't swap them.

## Usage

```bash
pnpm send
```

You'll see:

```
┌  Push a Notification
│
◇  Device        → All active devices
◇  Sound         → (Device default sound)
◇  Priority      → Normal
◇  Title         → Deploy complete
◇  Message       → Prod build green
◇  URL           →
◇  Sent
└  Done
```

## Scripts

| Command          | What it does                               |
| ---------------- | ------------------------------------------ |
| `pnpm send`      | Run the interactive form via `doppler run` |
| `pnpm lint`      | ESLint (type-checked rules)                |
| `pnpm typecheck` | `tsc --noEmit`                             |

## Agent skill: `pushover-send`

The repo bundles an AI-agent skill at [`skills/pushover-send/`](./skills/pushover-send/SKILL.md) so coding agents (Claude Code, Cursor, etc.) can send push notifications on your behalf — without running the interactive TUI and without needing Node or TypeScript at run time.

### What it is

- **`SKILL.md`** — tells an AI agent *when* to send a notification (phrases like "ping me when the build finishes", long-running tasks completing, errors in background work), *how* to pick a priority, *how* to write a good short notification, and *which flags* to pass the script.
- **`scripts/send.sh`** — a small, dependency-free bash script that posts to the Pushover API with `curl`. Reads `PUSHOVER_TOKEN` / `PUSHOVER_USER` from the environment.

### Using the script directly

```bash
# With Doppler (recommended)
doppler run -- skills/pushover-send/scripts/send.sh -m "Deploy finished" -t "CI"

# Or with plain env vars
PUSHOVER_TOKEN=... PUSHOVER_USER=... skills/pushover-send/scripts/send.sh \
  -m "Build failed on main@a1b2c3d" -t "CI" -p 1 \
  -u "https://ci.example.com/jobs/8421"
```

Flags:

| Flag | Meaning                                                                       | Limit            |
| ---- | ----------------------------------------------------------------------------- | ---------------- |
| `-m` | Message body (required)                                                       | ≤ 1024 chars     |
| `-t` | Title                                                                         | ≤ 250 chars      |
| `-p` | Priority: `-2`, `-1`, `0` (default), `1`, `2`                                 |                  |
| `-s` | Sound name (`pushover`, `bike`, `cosmic`, `magic`, `none`, …)                 | valid sound name |
| `-d` | Restrict to a single device; default sends to all active devices              |                  |
| `-u` | Supplementary URL to surface in the notification                              | ≤ 512 chars      |
| `-h` | Show help                                                                     |                  |

Emergency priority (`-p 2`) automatically sets `retry=30` and `expire=3600` inside the script because the Pushover API requires both fields for emergency alerts.

### Pointing an AI agent at it

Start your agent session with the Pushover secrets in the environment (via Doppler is easiest) and tell the agent the skill exists:

```bash
doppler run -- claude   # or: doppler run -- cursor / codex / etc.
```

Then in the conversation, you can say things like:

> "Kick off the long-running migration and ping me on Pushover when it finishes."

The agent consults `skills/pushover-send/SKILL.md`, runs the migration, and invokes `scripts/send.sh` with an appropriate `-m` / `-t` / `-p` when it's done. No interactive prompts, no manual step from you.

## Project layout

```
pushover-cli/
├── src/
│   ├── index.ts            # entry — orchestrates the flow
│   ├── pushover.ts         # Pushover API client + types
│   └── form.ts             # @clack/prompts form
├── skills/
│   └── pushover-send/      # agent skill: send notifications non-interactively
│       ├── SKILL.md
│       └── scripts/send.sh
├── eslint.config.js        # flat ESLint config
├── tsconfig.json           # strict TS
└── package.json
```

## Notes

- No `.env` file is committed or required — Doppler injects env vars at runtime.
- The Pushover API docs live at https://pushover.net/api.
- Emergency priority (`2`) defaults `retry=30s` and `expire=1h`; tweak in `src/index.ts` if needed.
