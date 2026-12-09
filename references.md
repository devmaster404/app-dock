# References and research: What's on your App Dock? (26 Nov 2026)

## 1. Can the dock be captured without manual screenshots?

| Piece | Finding | Status | Source |
|---|---|---|---|
| iPhone: Shortcuts "Take Screenshot" action | Added in iOS 14.5. Captures whatever is on screen when it runs | Confirmed (third-party guides) | [iMore](https://www.imore.com/ios-145-brings-orientation-lock-take-screenshot-and-5gdual-sim-actions-shortcuts) |
| iPhone: "Go to Home Screen" action | A user reports it working on iOS 18.2. Not confirmed in Apple's docs | **To test on a real iPhone** | [Apple Community](https://discussions.apple.com/thread/255908239) |
| iPhone: uploading from a Shortcut | "Get Contents of URL" can POST a file as a form to our API | Confirmed | [IndieWeb](https://indieweb.org/Shortcut) |
| iPhone: HEIC images | iOS saves HEIC by default; convert to JPEG in the Shortcut or accept HEIC on the server | Plan for it | [Chuck Grimmett](https://cagrimmett.com/2023/02/05/apple-shortcut-to-upload-photos-to-wordpress-media-library) |
| iPhone: one-tap trigger | Back Tap (iOS 14+) can run a shortcut | Confirmed | same guides |
| iPhone: fully silent background capture | Not possible: a Shortcut runs only when triggered | Limitation to state plainly | same guides |
| Android: share to the site | Installed PWA with a manifest `share_target` (POST, multipart, image `accept`) shows in the share sheet; a service worker receives it | Confirmed, needs install first | [MDN](https://developer.mozilla.org/en-US/docs/Web/Manifest/Reference/share_target), [web.dev](https://web.dev/articles/workbox-share-targets) |
| App names and icons | Apple Search API: `entity=software` search and `id` lookup, JSON, no key | Confirmed | [Apple docs](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html) |
| **Icon terms** | Apple allows app icons **only to promote store content, not for entertainment**, and asks large sites to cache | **Design rule:** every icon links to its App Store page; cache lookups | [Apple Performance Partners](https://performance-partners.apple.com/search-api) |

**What changes in the plan:**
1. Each icon on a dock card links to its App Store (or Play) page.
2. Shortcut flow: Go to Home Screen, then Wait 1s, then Take Screenshot, then Convert to JPEG, then upload. Test it on a real iPhone before promising "one tap".
3. A fallback icon library is built from user-confirmed crops, so recognition doesn't depend only on Apple.

## 2. Has this been done before?

| Site | What it was | Lesson | Source |
|---|---|---|---|
| Homescreen.me (2012) | Upload and share your iPhone home screen, device and wallpaper | Sharing alone isn't enough to keep people; there was no game | [MacStories](https://www.macstories.net/reviews/homescreen-me-upload-and-share-your-iphone-home-screen/), [TNW](https://thenextweb.com/apps/2012/07/20/homescreen-me-opens-signups-to-all-lets-you-beautifully-share-your-most-important-page-of-ios-apps/) |
| homescreen.is (2014) | Upload your home screen through an app; app-usage stats | Needed a native app to upload; we avoid that with Shortcuts and PWA | [AVC](https://avc.com/2014/12/homescreen-is/) |
| r/iOSsetups "Rate my setup" | Posts get hundreds of upvotes; comments are mostly "which apps?" and one-liners | Demand is real. "Which app is that?" is the top question, so app names under icons are a must | [Reddit thread](https://axebps-redlib.hf.space/r/iOSsetups/comments/1gav2q6/rate_the_setup) |
| Samsung Community "rate my home screen" | People ask for a score out of 10 | A score out of 10 is the natural format | [Samsung Community](https://r2.community.samsung.com/t5/Tech-Talk/OneUI-8-home-screen-setup/td-p/21056719) |
| PhoneArena home screen contest | Readers vote on finalists | Battles and contests drive votes | [PhoneArena](https://www.phonearena.com/news/home-screen-contest-finalists_id173194) |

**Our gap:** none of these combined fast capture, voting, battles and roasting. Earlier sites died on upload friction and having nothing to *do* after posting.

## 3. Design references: elegant like Days Until, but playful

| Reference | Take | Avoid |
|---|---|---|
| **Days Until** (our own: warm paper, italic serif display, pill buttons, calm rhythm) | The base system: paper, ink, an italic serif headline, generous space | Its density of tools and links; this site is one loop |
| [Warm editorial system](https://open-design.ai/systems/warm-editorial/) | A terracotta-style accent on warm off-white, "playful but never novelty", restrained chrome | Over-decorated chrome |
| Fraunces + Outfit pairing (warm editorial) | A serif with soft, wonky optical sizes reads playful while staying elegant | Pure high-contrast Didone: too serious |
| [Awwwards serif/editorial listings](https://awwwards.com/sites/editorial-new) | Big serif numbers as verdicts ("8.4") | Long-form magazine layouts |

**Still to gather in the UI build phase** (pipeline rule 26): real feed, battle and comment screens from Refero and Mobbin (both need connecting), plus 21st.dev components for the vote and swipe parts.
