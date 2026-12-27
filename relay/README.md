# The online quiz room

Lets phones join the live quiz from any network. The app opens a room, the phones join it with a 6-digit code, and the room passes messages between them. The questions' right answers and the scores stay in the app; the room stores nothing about the players and is deleted when the quiz ends or the presenter is gone for 15 minutes.

- `src/index.js` Cloudflare Worker and Durable Object, `src/room.js` the rules, `src/phone.html` the phone page (made by `node relay/build-page.mjs` from `electron/quiz-phone.html`).
- `dev.mjs` the same room on this computer, for tests: `node relay/dev.mjs`.

## Publish it (once)

1. `cd relay`
2. `npx wrangler@4 login` (opens Cloudflare in the browser)
3. `npx wrangler@4 deploy` (prints the address, like `https://quiz.your-name.workers.dev`)
4. Put that address in `.env.production`: `VITE_QUIZ_RELAY=https://quiz.your-name.workers.dev`, then build the app.

Without that line the app has no online quiz and never contacts the internet for it.
