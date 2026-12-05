# hack-hang: CMU AI Life Copilot

## Run
```
npm install
cp .env.example .env.local   # fill in the keys; never commit them
npm run dev                  # http://localhost:3000
```
Without keys the app still runs on seeded demo data.

## Build with agents
| Computer | Branch | In Claude Code, type |
|---|---|---|
| 1 | `agent-a/platform-profile` | `/agent-a` |
| 2 | `agent-b/engine` | `/agent-b` |
| 3 | `agent-c/opportunities-community` | `/agent-c` |

Start with `git fetch && git checkout <branch>`. Plan: `docs/plan/`. Prompts: `docs/agents/`.

## Google sign-in setup (once)
1. console.cloud.google.com: create a project and enable the Google Calendar API.
2. OAuth consent screen: External, Testing; add each demo account as a test user; add the `calendar.readonly` scope.
3. Credentials: OAuth client ID, Web application, redirect URI `http://localhost:3000/api/auth/callback/google`.
4. Put the ID, secret and `AUTH_SECRET` (`openssl rand -base64 32`) in `.env.local`.
