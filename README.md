# Both Sides

Ask a question and two AI models argue it out, one for and one against. A judge decides who made the stronger case: one AI, a panel of three AIs, or you.

**Status:** work in progress. The app and server run end to end, but the debates are mocked for now; real models get connected next.

## Tech

| Part | Built with |
|---|---|
| `app/` | Expo, React Native and TypeScript, with Expo Router. Runs as a website now; iOS and Android later. |
| `server/` | Node.js, TypeScript and [Hono](https://hono.dev). Validates each debate and streams it back word by word. Will hold the API keys. |

## Run it

Open two terminals.

```powershell
# Terminal 1: the server
cd server
npm install    # first time only
npm run dev    # http://localhost:8787
```

```powershell
# Terminal 2: the app
cd app
npm install    # first time only
npm run web    # http://localhost:8081
```

## How a debate flows

1. The setup screen asks the server for the model list (`GET /api/models`).
2. Starting a debate sends the question, the two debaters, the judge and the round count to `POST /api/debate`.
3. The server checks the setup (two different debaters, 1 to 5 rounds, and a judge can never be a debater), then streams back one JSON event per line: each turn's text arrives word by word, then the judges' ballots and the verdict.
4. With "You" as judge, the server stops after the last turn and the app asks you to pick the winner.

The mock debate lives in `server/src/mock.ts`. Connecting real models means replacing it with calls to each provider, using keys from `server/.env` (see `server/.env.example`). The `.env` file is never committed.

## Checks

```powershell
cd app;    npm run typecheck; npm run lint
cd server; npm run typecheck
```
