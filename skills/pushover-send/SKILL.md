---
name: pushover-send
description: Send a push notification to the user's phone or other Pushover devices via the Pushover HTTP API. Use this whenever the user asks to be notified, pinged, alerted, or messaged about an event — phrases like "let me know when X finishes", "ping me when this is done", "notify me if the build fails", "send me a push", "text/alert my phone", "shoot me a notification". Also use proactively when a long-running task the user started (build, deploy, migration, data pipeline, training run) completes with meaningful results, so they get a real-time alert even after switching away from the terminal. Do NOT use for routine in-conversation replies or for sending messages to anyone other than the account owner. Requires PUSHOVER_TOKEN and PUSHOVER_USER in the environment, typically injected via Doppler.
---

# Pushover Send

Send a push notification to the user's Pushover devices (phone, tablet, desktop) via the Pushover REST API.

## When to trigger this skill

Use this skill whenever the user wants to be alerted about an event, especially an asynchronous one they aren't actively watching. Strong signals:

- Explicit asks: "notify me when…", "ping me when…", "let me know when…", "alert me if…", "shoot me a push when…", "send it to my phone", "text me when…"
- Long-running work finishes: a deploy, build, test run, database migration, data pipeline, ML training job, scraping task, or any task the user started and walked away from
- Errors or noteworthy state changes in background work the user isn't watching

Do not use this skill for:

- Normal in-conversation responses — just reply in the chat
- Sending messages to anyone other than the account owner (Pushover is one-way, to the user's own devices)
- High-frequency polling or log streaming — Pushover is for discrete notifications, not a log pipe

## Prerequisites

The skill script needs two environment variables:

- `PUSHOVER_TOKEN` — the Pushover **application** token (from https://pushover.net/apps → your app → "API Token/Key")
- `PUSHOVER_USER` — the Pushover **user** key (from the main dashboard at https://pushover.net → top right, "Your User Key")

These are different keys — don't swap them.

The recommended way to provide them is via [Doppler](https://www.doppler.com): store the secrets in a Doppler config and launch the shell / agent session with `doppler run -- …`. Any other method that populates the env (direct export, `.envrc`, CI secrets) works too.

If either variable is missing, the script exits with a clear error. Tell the user to configure the secrets and retry rather than guessing values.

## How to send a notification

Invoke `scripts/send.sh` with the message and any optional flags. Resolve the script path relative to this skill's base directory (e.g. `<skill-dir>/scripts/send.sh`). The script uses `curl` — no Node or TypeScript runtime needed, so it is safe to call from any agent context.

### Minimal example

```bash
scripts/send.sh -m "Deploy to production finished"
```

### With title and priority

```bash
scripts/send.sh -m "Prod build failed on commit a1b2c3d" -t "CI" -p 1
```

### With URL and sound

```bash
scripts/send.sh \
  -m "New PR needs review" \
  -t "GitHub" \
  -u "https://github.com/acme/repo/pull/42" \
  -s "bike"
```

### All flags

| Flag   | Meaning                                                                                   | Limits                 |
| ------ | ----------------------------------------------------------------------------------------- | ---------------------- |
| `-m`   | Message body (required)                                                                   | ≤ 1024 characters      |
| `-t`   | Title; defaults to the Pushover app's name if omitted                                     | ≤ 250 characters       |
| `-p`   | Priority: `-2`, `-1`, `0` (default), `1`, `2`                                             |                        |
| `-s`   | Sound name, e.g. `pushover`, `bike`, `cosmic`, `falling`, `magic`, `none` to silence      | must be a valid sound  |
| `-d`   | Restrict delivery to one specific device by name; default sends to all active devices    |                        |
| `-u`   | Supplementary URL surfaced in the notification                                            | ≤ 512 characters       |
| `-h`   | Print the script's own help                                                               |                        |

### Priority guidance

Picking the right priority matters — the wrong choice wakes the user up or hides important alerts.

| Priority | Behavior                                                                 | Use for                                                             |
| -------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `-2`     | Silent, no sound or vibration                                            | Low-value "for the record" events the user probably won't look at  |
| `-1`     | Quiet, no sound                                                          | Low-importance status updates                                       |
| `0`      | Default sound, respects quiet hours                                      | Almost everything — the correct default                             |
| `1`      | High priority, bypasses user's quiet hours, always makes a sound         | Things the user explicitly asked to be actively alerted about       |
| `2`      | Emergency, repeats until the user acknowledges (requires retry/expire)   | Reserve for genuine emergencies or if the user explicitly asks for it |

Default to `0`. Escalate to `1` only when the user's phrasing shows they want to be *actively* interrupted ("page me", "alert me immediately", "wake me if…"). Never pick `2` on your own — only use it if the user explicitly says "emergency" or similar.

Emergency (`p=2`) automatically sets `retry=30` and `expire=3600` (1 hour) inside the script, because the Pushover API rejects emergency notifications without both fields.

## Writing good notification content

The user will see a small card with a title, a message body, and maybe a URL. Design the content for that format:

- **Title**: a short category tag so the user knows at a glance what this is about (`"CI"`, `"Deploy"`, `"Backup"`, `"Error"`). Skip the title only if the default app name already says it clearly.
- **Message**: one or two lines, lead with the most important information (what happened, and the outcome). Include a short identifier (commit hash, job name, file count) so the user can tell runs apart without opening anything.
- **URL**: include a direct link to the thing the user should look at next (PR, job log, dashboard). Use it whenever a followup is likely.

Good:

```
Title: Deploy
Message: prod deploy succeeded on main@a1b2c3d (2m 14s)
URL: https://ci.example.com/jobs/8421
```

Bad (too vague, no actionable info):

```
Title: Done
Message: Task complete
```

Don't stuff the message with everything you know. Pick the details a phone-screen-sized card can show.

## Output and error handling

- On success, the script prints the raw Pushover JSON response (which contains a `request` UUID) and exits `0`. Do not re-notify on success.
- On failure (network error, bad token, invalid field), the script prints the error and exits non-zero. Surface the error to the user in the conversation — do NOT silently retry, and do NOT attempt to work around missing credentials by hard-coding values.
- If the user sees "application token is invalid" or "user identifier is not a valid user", their `PUSHOVER_TOKEN` / `PUSHOVER_USER` in Doppler is wrong. Tell them to verify the two keys (they are commonly swapped).

## Don't spam

One notification per noteworthy event is the rule. If several things happen in quick succession, batch them into a single well-structured message instead of firing multiple pushes. Respect the user's attention — a push notification is an interruption.

## Related project

This skill lives inside the [pushover-cli](../../README.md) project, which also provides an interactive terminal form (`pnpm send`) for humans. The skill uses the bundled bash script directly instead of the Node CLI so it has no runtime dependencies and works in any agent environment.
