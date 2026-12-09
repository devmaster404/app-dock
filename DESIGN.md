# DESIGN.md: What's on your App Dock? · Direction B, Gallery Wall

**Idea:** every dock is hung like a work of art, with a deadpan museum wall label. Elegant like Days Until: serif, calm space, one accent. The play is in the joke: docks get titles ("Study in Lanyard"), the critics are the public, and roasts become the label.

Chosen by the owner, 26 Nov 2026. The blind panel scored this direction 6.8, so it carries their fixes below.

## The panel's critique, and what changes
| Weak point (judge) | Change |
|---|---|
| Not playful enough, cold and very white (critic, owner) | Warmer wall (`#f6f3ec`), red-dot "sold" stickers for loved docks, a tilted roast card pinned to the frame, confetti on a battle win |
| Dock cards small and stiff; docks should be the star (owner) | Frames 30% bigger; icons 72px on desktop and 60px on phone; one hero dock hung large, not three small ones |
| The battle has no drama (critic, owner) | Two frames, a red "vs.", then a live vote bar that fills, and the winner gets a red dot and confetti |
| Tiny monospace text is hard to read on a phone (customer) | Mono only for short labels at 13px or larger; body text at 17px; contrast measured at 4.5:1 or better |
| Hard to understand in five seconds (customer) | The hero line keeps the name: "What's on your App Dock?" in large type, then "Your dock is a self-portrait." as the second line |
| The wordmark wraps on phone (critic) | Short phone wordmark "App Dock?" |
| From A and C (best ideas) | C's **Mid / Roast / Love** quick buttons on each frame; A's tilted reaction stickers |

## Tokens
| Role | Token | Value |
|---|---|---|
| Wall (page) | `--wall` | `#f6f3ec` (warm, not white) |
| Wall, deeper (exhibit bays) | `--wall-2` | `#ece7dc` |
| Frame (cards) | `--frame` | `#ffffff` |
| Ink | `--ink` | `#111110` |
| Ink, secondary | `--ink-2` | `#4a4a46` |
| Ink, labels | `--ink-3` | `#66655f` (at least 4.5:1 on `--wall`; to measure) |
| Rule | `--rule` | `#e0dbd0` |
| Accent: red dot | `--red` | `#d7261e` (buttons, "loved" dots, vs.) |
| Display font | `--f-display` | Instrument Serif; italic for the punchline word |
| UI font | `--f-ui` | Inter Tight 400, 500, 600 |
| Label font | `--f-label` | IBM Plex Mono 400, 500; labels only, 13px or larger |
| Radius | | Frames 2px (like a picture frame); icons 22%; buttons pill |
| Space | | 4, 8, 12, 16, 24, 40, 64, 96, 144 |
| Shadow | | Frame: hairline plus a long soft drop, `0 30px 60px -30px rgb(17 17 16 / .25)` |

**One accent lock:** red appears only on buttons, dots and "vs.". The app icons supply all the other colour. Light only at launch; dark mode is a question for you.

## Type scale
| Step | Desktop | Phone | Font |
|---|---|---|---|
| Hero | 136 / 0.98 | 52 / 1.0 | Instrument Serif |
| Section | 72 / 1.0 | 40 / 1.05 | Instrument Serif |
| Dock title (wall label) | 26 / 1.15 italic | 22 / 1.2 | Instrument Serif |
| Body | 17 / 1.6 | 17 / 1.6 | Inter Tight |
| App name under icon | 13 / 1.3 | 12 / 1.3 | Inter Tight 500 |
| Label (owner, phone, score) | 13 / 1.45 caps | 13 / 1.45 | IBM Plex Mono |

## The dock frame (core component)
- A white frame holding the **real icon pictures cut from the user's screenshot** (see CAPTURE.md), each with its **app name in text** underneath, and each linking to its store page.
- **Wall label** under it: italic title (the community's or the owner's), `@handle · iPhone`, the four app names, then the score with a red dot.
- **Pinned roast:** the top comment, on a slightly tilted paper card clipped to the frame corner.
- **Quick rate:** Mid 😐 / Roast 💀 / Love 🔥, plus a 1–10 score.
- **States:** default, hover (lifts 6px), loved (red dot sticker), your own dock (a "Your work" label), awaiting confirmation (icons with "Is this Spotify?" chips), reported or hidden.

## Page structure (home)
1. Header: wordmark, Feed, Battles, Rankings, **Post your dock**
2. Hero: "What's on your App Dock?" plus "Your dock is a self-portrait." and one large hung dock with its label and pinned roast
3. Submit your work: iPhone one tap, Android one share, "We name the apps", with the confirm screen shown (real icons plus names)
4. The critics are in: the feed of 3 frames with roasts and quick rate
5. Two docks. One wall.: a battle with a live vote bar
6. This week's collection: rankings
7. Roast mode and "Only the dock is hung" (privacy)
8. Closing: "The gallery is open." with Post and Judge
9. Footer: Privacy, Rules, Report

## Motion (Phase 6 detail; budget now)
- A frame lifts on hover (0.5s, ease-out-expo)
- A roast card swings into place once (spring, 0.6s)
- Red dot "sold" sticker on Love (scale 1.4 to 1, 0.35s)
- Battle: the vote bar fills (0.6s), then about 1s of confetti for the winner
- Everything is off under reduced motion, with no information lost

## Rules
- No invented data: example docks are labelled "Example" on the concept.
- Every icon is a cut-out of the user's own screen plus a store link; no decorative Apple artwork.
- No em-dashes, eyebrow labels or same-size card rows; photo-free (the icons are the imagery).
- Concept previews carry a visible label and `noindex`, and their forms can't submit.

## Open questions for you
1. Dark mode at launch, or light only?
2. Who titles a dock ("Study in Lanyard"): the poster, the top-voted suggestion, or an automatic title from the apps?
3. A domain name to check.
