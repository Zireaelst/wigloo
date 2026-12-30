# Contributing

Issues and pull requests are welcome in English or Turkish. / Türkçe ya da İngilizce yazabilirsin.

## Easy first contributions

| I want to add | Edit |
|---|---|
| Prompts and awards in Turkish | `lib/oyunlar.ts`, `lib/defaults.ts` |
| Prompts and awards in English | `lib/en-icerik.ts` |
| A better English text | `lib/en.ts` |
| A drawing | `public/k`, using the style in [docs/cizim.md](docs/cizim.md) |

Prompts should be fun for people who have just met. Nothing about looks, religion, politics or anyone's private life.

## How the code is laid out

- `lib/ops.ts`: all game rules. Every change to a show goes through here on the server.
- `lib/flow.ts`: what comes next in the night.
- `components/Tv.tsx`, `Phone.tsx`, `Yonet.tsx`: the TV, the phones and the host's desk.
- `lib/store.ts`: storage. It uses local files at home and Supabase online.
- `lib/marka.ts`: the name and the mascot.

Code names and comments are in Turkish. English is fine in new code.

## Text on screen

Write the text in Turkish inside `t("…")`, then add its English to `lib/en.ts`. `node test/dil.mjs` lists anything you missed.

A third language needs its own dictionary next to `lib/en.ts`, its own prompts next to `lib/en-icerik.ts`, and an entry in `lib/dil.ts`.

## Before you open a pull request

```bash
npm install
npm run build
npm start
```

Then, in a second terminal:

```bash
npm test
```

Tests need Chrome. They play whole nights in real browser windows, and save screenshots in `docs/ekran`. The account test starts its own server with a small fake Supabase, so you don't need any keys.

Keep pull requests to one topic, and add a screenshot if something looks different. Never commit real people's photos, presentations or names.
