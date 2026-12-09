# Dock capture: how the real app icons and names get onto the page

**Goal:** every posted dock shows each app's **real icon picture** with its **name written beside or under it**. The user never picks apps or crops anything.

## Where the icon pictures come from
The icon pictures are **cut out of the user's own screenshot**: the actual pixels of their dock. Benefits:
- They look exactly like the person's phone: themed icons, dark-mode icons and custom icon packs included.
- No dependence on Apple's artwork. Apple's terms allow its icons only "to promote store content", so we don't display Apple's artwork as decoration.
- The App Store and Play databases are used only to **name** each app and link to its store page.

## The steps (run on the server when a screenshot arrives)

1. **Normalise.** Convert HEIC to PNG and read the screen size, which tells us the phone model and dock position.
2. **Find the dock.**
   - **iPhone:** the dock is the frosted rounded rectangle at the bottom. Scan upward from the bottom for the band whose edges are a rounded rectangle and whose blur differs from the wallpaper.
   - **Android:** the bottom row of icons sits just above the navigation bar or gesture handle. Find the row of evenly spaced icon-sized shapes.
   - **Fallback:** the user drags one box over the dock. This only appears if detection isn't confident.
3. **Cut out each icon.**
   - Inside the dock band, find the rounded-square (or circle) shapes. They are equal in size and evenly spaced; their count is usually 4, and up to 6 on some Android phones.
   - Crop each at full resolution with its rounded mask, so the picture is the icon alone, on a transparent background.
4. **Read any labels.** Android usually prints the app name under each icon, so it is read with text recognition (OCR) and used as the strongest clue. iPhone docks have no labels.
5. **Name each icon.** Match each cut-out against an icon library and keep the top 3 guesses with a confidence score. The library is built from:
   - App Store Search API (`entity=software`) and Play Store icons: name, store link, and the icon used only for matching;
   - every icon users have already confirmed, so recognition improves with each post, including for themed and custom icons.

   Matching uses an image fingerprint: an embedding, plus a perceptual hash for exact repeats.
6. **Confirm screen.** Shows each **real icon picture with its name beside it**, for example "[icon] Spotify ✓".
   - Low-confidence guesses get a soft "Is this Spotify?" with the 3 guesses and a search box.
   - One tap, **Looks right**, posts the dock.
7. **Store only the dock.** Keep the icon cut-outs and the dock strip; delete the full screenshot straight away.

## How it shows on the site
Every dock card shows the icon pictures in their real order, each with its **name in text** underneath. That text is readable by screen readers and searchable ("docks with Spotify"). Each icon links to its store page.

## What to test before promising it
- A real iPhone: Go to Home Screen, Take Screenshot, upload
- Light and dark mode, tinted icons (iOS 18 and later), Samsung and Pixel docks
- Recognition accuracy on 50 real screenshots; aim for 90% or more correct names before launch, with the confirm screen catching the rest
