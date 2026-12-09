# What's on your App Dock? — Plan (draft 1, 26 Nov 2026)

## The idea
People post their phone's app dock. Everyone else reacts, comments, roasts and votes on it, and they do the same back.

## Decisions so far (from the interview)
| Question | Answer |
|---|---|
| Phones at launch | iPhone and Android |
| Rating | Many modes. Launch with: dock feed with comments, head-to-head battles, roast mode |
| Tone | Anything goes. Legal minimum only: no doxxing, threats or illegal images; report button and takedown |
| Accounts | Anyone can rate; posting a dock needs Google or Apple sign-in |
| Audience | Everyone |
| Look | Elegant like Days Until, but playful. Chosen direction: **B Gallery Wall** (see DESIGN.md) |
| First-month goal | Go viral, free (share cards drive growth) |

## Look and feel: elegant like Days Until, but playful
Keep from Days Until:
- warm paper background and near-black ink
- italic serif display headlines, like "Find out what's when."
- generous space and a calm, editorial rhythm
- quiet controls with pill-shaped buttons

Add the play:
- **The icons are the colour.** The page stays calm so every dock reads like a little bright still-life.
- **Witty serif headlines:** "Show us your dock.", "Judge freely.", "This dock is a cry for help."
- **Small physical moments:** icons settle in with a soft bounce, a reaction pops like a sticker, a battle winner gets a little confetti, a roast lands with a gentle shake.
- **Score as an editorial verdict:** a big serif number ("8.4") with one line of judgement.
- **Hand-placed reaction stickers** (🔥 💀 🤓), slightly rotated on the dock card.

Avoid: neon, gradients, meme-generator clutter, cartoon mascots.

## Getting the dock without manual screenshots or app picking
A website cannot see which apps are on a phone (browsers block it on every platform), so capture uses a small helper on the phone:

- **iPhone:** an Apple Shortcut we provide. It goes to the home screen, takes the screenshot itself, crops it to the dock and uploads it. It can run from Back Tap (double-tap the back of the phone). Set up once, then one tap.
- **Android:** the site installs as an app (PWA), which puts it in Android's share menu. Screenshot, then Share → App Dock. A native Android app could go further, but Google Play strictly limits apps that read other apps or the screen; later, if ever.
- **Fallback, any phone:** upload a screenshot, or search and pick apps.

**Recognition:** real icon pictures are cut from the user's own screenshot and shown with each app's name in text; matching only names them. Full spec: CAPTURE.md.

**Privacy:** only the dock strip is kept. Wallpaper, notifications and the rest of the screen are cropped and deleted before storage.

## The loop
1. Post your dock (Shortcut, share, or upload).
2. Rate others: feed, battles, roast mode.
3. See your verdict: score, percentile, top reactions, best roast, the app people loved or hated.
4. Share an auto-made image card ("My dock scored 8.4") to stories and TikTok, linking back.

## Launch features
- Dock capture (iPhone Shortcut, Android share, upload fallback) with automatic app recognition and a confirm step
- **Dock feed:** scroll docks, react, comment, score
- **Head-to-head battles:** two docks, pick one; Elo-style rankings and leaderboard
- **Roast mode:** feed sorted by funniest comments; top roast pinned on each dock
- Your dock page: results and share image
- Leaderboards: top docks this week, most roasted, by phone type
- Report button, takedown, rate limits and one vote per account per dock against brigading

## Next
App stats (most common apps, rarest docks), dock history, friends and groups, quick-rate mode, iOS-style and Pixel-style dock card themes, Dock of the week.

## Tech
Same stack as Days Until:
- Cloudflare Pages for the site and API
- D1 for docks, votes and comments
- R2 for dock images
- Workers AI or image embeddings for icon matching
- Google and Apple sign-in

Free tier to start; a domain is the only paid step.

## Still open
- Name and domain (whatsonyourdock.com or similar: availability to check)
- Sites you like and dislike the look of
- Moderation: who reviews reports, and how fast
- Age gate (13+ recommended, since the audience is everyone)
