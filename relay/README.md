# The show's private relay

`index.js` is a small Cloudflare Worker. It carries messages between the big screen (`/show/`), the phones (`/play/`),
and Daniel's remote during a live show.

- A phone's answers and messages go to the screen and nowhere else.
- Only the screen, which holds the room's key, can change what phones see.
- The relay stores the newest copy of what is on the screen and nothing else. A room is wiped a day and a half after
  its screen was last heard.

Cloudflare deploys it from this repository using `wrangler.jsonc` in the repository's top folder. The pages reach it
at the address in `BACKEND` in `/seminar/topics.js`. While `BACKEND` is empty, the show uses free public relays.

To run it on a laptop for testing: `npx wrangler dev --port 8787` from the top folder, then open the pages with
`?devws=ws://localhost:8787` added to the address.
