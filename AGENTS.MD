# AGENTS.md (EasyCRM)

See [CLAUDE.md](CLAUDE.md) for the canonical rules, repo layout, local setup, CI checks, and API conventions.

## Mandatory rule

- **No emojis in source code** (`.ts`, `.tsx`, `.js`, `.jsx`, `.py`, etc.): use `[OK]`, `[ERROR]`, `[INFO]`, `[WARN]` instead. Enforced in CI by `apps/api/src/config/sourceHygiene.test.ts`. Emojis are fine in `.md` files.
