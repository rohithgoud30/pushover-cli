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

## Project layout

```
pushover-cli/
├── send.ts             # the entire CLI
├── eslint.config.js    # flat ESLint config
├── tsconfig.json       # strict TS
└── package.json
```

## Notes

- No `.env` file is committed or required — Doppler injects env vars at runtime.
- The Pushover API docs live at https://pushover.net/api.
- Emergency priority (`2`) defaults `retry=30s` and `expire=1h`; tweak in `send.ts` if needed.
