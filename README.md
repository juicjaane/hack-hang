# hack-hang: CMU AI Life Copilot

## Run
```
npm install
cp .env.example .env.local   # fill in the keys; never commit them
npm run dev                  # http://localhost:3000 (this computer only)
```
Without keys the app still runs on seeded demo data.

## Demo walk-through
1. "Reset to onboarding", answer the 4 questions, check `/profile`.
2. `/tracker`: "Download demo screenshot", then drop it in. Review the changes and "Accept all".
3. `/week`: press the mic (or V) and say "push leg day to Friday".
4. `/research`: "Draft email". `/ta`: preview a role. `/community`: join the study group.
5. `/today`: weekly load.

## Working on it
All current code is on `main`. Start your own branch from it and open a pull request:
```
git clone https://github.com/juicjaane/hack-hang.git
cd hack-hang && npm install && npm run dev
git checkout -b <your-branch>
```
Before pushing: `npm run typecheck && npm run build`.

No keys are needed for UI work. Without `ANTHROPIC_API_KEY`, screenshots are read on your computer, and chat, voice, planning and drafts use built-in rules.
The `agent-*` branches and `docs/agents/` are the history of the first build.

## Google sign-in setup (once)
1. console.cloud.google.com: create a project and enable the Google Calendar API.
2. OAuth consent screen: External, Testing; add each demo account as a test user; add the `calendar.readonly` scope.
3. Credentials: OAuth client ID, Web application, redirect URI `http://localhost:3000/api/auth/callback/google`.
4. Put the ID, secret and `AUTH_SECRET` (`openssl rand -base64 32`) in `.env.local`.
