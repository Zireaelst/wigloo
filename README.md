# Wigloo

**The TV is the stage, phones are the ballots.** [Türkçe](README.tr.md)

Wigloo is an open source party game for a room full of friends. Everyone presents their year, the room scores it, and trophies are handed out at the end. In between there are drawing, writing and guessing games. Your host is Waddly, a penguin.

| | |
|---|---|
| ![The wheel picks the next presenter](docs/tanitim/tv-wheel.jpg) | ![Scorecards are revealed](docs/tanitim/tv-score.jpg) |
| ![Voting for an award](docs/tanitim/tv-vote.jpg) | ![The presentation editor](docs/tanitim/editor.jpg) |

## How a night goes

1. The host starts a show and puts it on the TV.
2. Guests scan the QR code. No app and no account needed.
3. Everyone uploads a PDF or builds slides on their phone or computer.
4. The wheel picks who's next. The room reacts, throws tomatoes and gives scores.
5. Nine games fill the breaks: Fill the Gap, Art Corner, Most Likely To, Who's Got the Bomb?, Whack-a-Waddly, Bluff, Find the Spy, Freeze! and Broken Picture.
6. The room votes, the envelopes open, and everyone goes home with a trophy.

Up to 24 players, in English or Turkish. The current theme is New Year's, and more themes are welcome.

## Run it at home

You need Node.js 22 or newer. No database, no keys, no account.

```bash
git clone https://github.com/Zireaelst/wigloo.git
cd wigloo
npm install
npm run parti
```

Open the address shown in the terminal on the computer connected to your TV. Phones must be on the same Wi-Fi. Everything is stored in the `.data` folder.

## Put it online

1. Create a [Supabase](https://supabase.com) project and run [`supabase/kurulum.sql`](supabase/kurulum.sql) in its SQL Editor.
2. Import the repo into [Vercel](https://vercel.com) and add the variables from [`.env.example`](.env.example).
3. In Supabase, under Authentication > URL Configuration, set the Site URL to your address and add `https://your-address/` to the redirect URLs.
4. Set up at least one way for hosts to sign in:
   - **Email link:** connect your own SMTP server. Supabase's built-in mail is only meant for testing.
   - **Google:** turn on the Google provider in Supabase. The button appears by itself.

Only hosts sign in. Set `HESAP=0` if you don't want accounts at all.

Shows that haven't been used for 30 days are deleted every day, along with their photos. This needs `CRON_SECRET`. If you change what is stored, update the [privacy page](app/gizlilik/page.tsx) too.

## Contribute

New prompts, games, themes, languages and drawings are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Found a security problem? Please report it privately from the repo's Security tab.

## License and credits

The code is [MIT](LICENSE). Emoji are [Microsoft Fluent](https://github.com/microsoft/fluentui-emoji) (MIT), icons are [Phosphor](https://phosphoricons.com) (MIT), and PDFs are read with [PDF.js](https://mozilla.github.io/pdf.js/) (Apache 2.0). The characters and awards were drawn with Google Gemini. All sounds are generated in code.
