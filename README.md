<p align="center">
  <a href="https://app-dock.pages.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/wordmark-dark.png" />
    <img src=".github/readme/wordmark.png" alt="App Dock" width="340" />
  </picture>
  </a>
</p>

<p align="center"><em>Your dock is a self‑portrait.</em></p>

<p align="center">
  <a href="https://app-dock.pages.dev"><img src="https://img.shields.io/badge/live-app--dock.pages.dev-24292f?style=flat" alt="live: app-dock.pages.dev" /></a>
  &nbsp;
  <a href="https://pages.cloudflare.com"><img src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-f38020?style=flat" alt="hosted on: Cloudflare Pages" /></a>
  &nbsp;
  <a href="https://github.com/devmaster404/app-dock/actions/workflows/deploy.yml"><img src="https://github.com/devmaster404/app-dock/actions/workflows/deploy.yml/badge.svg" alt="Deploy" /></a>
  &nbsp;
  <img src="https://img.shields.io/badge/preview-before%20launch-24292f?style=flat" alt="preview: before launch" />
  &nbsp;
  <img src="https://img.shields.io/badge/Pages-Functions%20+%20D1-24292f?style=flat" alt="Pages: Functions + D1" />
</p>

<p align="center">
  <a href="https://app-dock.pages.dev">
  <picture>
    <img src=".github/readme/hero.jpg" alt="App Dock homepage" width="100%" />
  </picture>
  </a>
</p>

**What’s on your App Dock?** lets people post the four apps on their phone’s dock and have the internet rate it, roast it and battle it. Post a screenshot and the site finds the dock, cuts out each real icon, names every app and hangs it on the wall. The rest of the screenshot never leaves your phone.

<table>
  <tr>
    <td width="50%"><img src=".github/readme/desktop-1.jpg" alt="App Dock on desktop" /></td>
    <td width="50%"><img src=".github/readme/desktop-2.jpg" alt="App Dock on desktop, further down" /></td>
  </tr>
</table>
<p align="center">
  <img src=".github/readme/phone-1.jpg" alt="App Dock on a phone" width="24%" />
  &nbsp;&nbsp;
  <img src=".github/readme/phone-2.jpg" alt="App Dock on a phone, further down" width="24%" />
</p>

## Try it

**[app-dock.pages.dev](https://app-dock.pages.dev)**, free, in any browser.

<details>
<summary>Run it locally</summary>

```bash
npx wrangler d1 execute app-dock --local --file=schema.sql
npx wrangler pages dev site --port 8799
```
Set `GOOGLE_CLIENT_ID` in `.dev.vars` to test sign-in.
</details>

## How it works

1. **Capture runs in the browser.** `site/capture.js` finds the dock by edge detection: vertical edges paired into equal, evenly spaced squares, scanned up from the bottom of the screen. Each icon is cut out with a rounded mask.
2. **You confirm the names.** Each icon gets a suggested app name; tap “Looks right” or fix one.
3. **Anyone can rate, battle and roast.** Ratings, battles (Elo) and comments need no sign-in. Posting a dock needs a Google sign-in, up to 5 docks a day.
4. **One share on Android, one tap on iPhone.** Install the site and use Share → App Dock. The share target keeps the image for 10 minutes in the edge cache, never in the database.
5. **Moderation built in.** Three separate reports hide a dock or review automatically.

## The pieces

| Path | What it is |
| --- | --- |
| `site/` | The homepage, `app.js` (feed, battles, post flow) and `capture.js` (dock finder). |
| `functions/api/[[route]].js` | One router for every API endpoint. |
| `schema.sql` | D1 tables: users, sessions, docks, ratings, comments, votes, reports. |
| `design-system/`, `wireframe/`, `directions/` | The design process: three directions, the wireframe and the spec sheet. |

## Deploys

Every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml), which publishes it to the `app-dock` Cloudflare Pages project with Wrangler. The site lives at [app-dock.pages.dev](https://app-dock.pages.dev).

## Common Questions

**Does my whole screenshot get uploaded?**  
No. The dock is found and cut out in your browser. Only the four icons and their names are posted.

**Do I need an account?**  
Only to post. Rating, battles and reading are open to everyone.

<sub>Made by RTX Studios. More: [Days Until](https://github.com/devmaster404/days-until) · [BeatMyUI](https://github.com/devmaster404/beatmyui) · [By The Second](https://github.com/devmaster404/bythesecond) · [Higher or Lower](https://github.com/devmaster404/higherorlower) · [Inflation Time Machine](https://github.com/devmaster404/inflationtime) · [Laptop Finder](https://github.com/devmaster404/laptopfinder) · [PC Build Planner](https://github.com/devmaster404/pcbuildplanner) · [Rigscope](https://github.com/devmaster404/rigscope) · [Salary Compare](https://github.com/devmaster404/salarycompare) · [The Cage](https://github.com/devmaster404/thecage) · [Who Knows](https://github.com/devmaster404/whoknows-app).</sub>
