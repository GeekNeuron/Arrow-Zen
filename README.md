# Arrow Zen

An arrow-snake puzzle for the browser, in plain Canvas + JavaScript with no dependencies. seven languages (English, Spanish, Portuguese, Indonesian, Turkish, Persian and Arabic; Persian and Arabic are right-to-left), 24 colour themes (dark and light), installable and playable offline.

**License: MIT** (see `LICENSE`). The game logic is shared with the Arrow Zen Android project. Third-party assets keep their own licenses: see `THIRD_PARTY_NOTICES.md`.

## Gameplay
- Tap a snake whose path in front of its head is clear to slide it out. Tapping a blocked snake costs a life and flashes it solid red for 3 s
- **Lives (3, 2 or 1 depending on the tier), 3 undos per attempt and a shared stock of hints** (starts at 5, +1 every 3 boards, +1 for every first daily clear). Hints flash a snake you can remove; Undo brings back the last removed snake. When you run out of lives you can spend a heart refill (+1 every 10 boards)
- **Stars**: 3 stars for no lost heart, 2 for one, 1 for more. Replay any reached level from the grid button next to the level number on the home screen to improve its stars. Campaign boards are seeded by level number, so a level is the same board every time
- Pinch/wheel zoom, pan, guide lines, dotted empty cells, save and resume. Arrows that you pull out turn orange while they leave (blocked taps still flash red), and the grid dots they uncover pop in one after another. Clearing a board plays an "arrow volley": arrows in the game's own style burst out of the board centre while a gold wave lights the grid dots, then a win card drops in with a drawn check badge, stars that stamp in one by one, and an XP count-up
- Level generator (`generator.js`, in a Web Worker with a progress bar), fill-the-board mode, **500 board shapes** (general-purpose silhouettes of Material Icons and Noto Emoji, see Credits), all checked so the generator can fill them at small and large sizes, eight difficulty tiers (Easy, Normal, Hard, Expert, Super hard, Nightmare, Legendary, Mythic) in a fixed order: every level belongs to a window of two neighbouring tiers (levels 1–15 mix Easy and Normal, 16–35 Normal and Hard, 36–60 Hard and Expert, and so on up to Mythic from level 251). Which of the two a level gets is pseudo-random but always the same for that level, trends harder through the window, and a tier never comes back once its window has passed. The tier decides the real board: board size (up to 40×40), a target arrow count (about 4–9 on the easiest levels up to 300–440 on Mythic) and lives (3, 2 or 1). The windows are shown on the Levels page

## Modes and meta game
- **Time attack**: 90 s on the clock, +8 s per cleared board, -5 s per mistake. **Endless**: 3 lives for the whole run (+1 heart every 3 boards), boards keep growing. Best scores are kept; neither writes a save
- **Challenge**: monthly calendar starting from the month you first opened the game. Every day has its own date-seeded board (identical for everyone). Play today or catch up on earlier days. First clear of a day: +25 XP and streak. Clear the whole month to light the trophy.
- **Streak**, offline **Leagues** (12 tiers, Bronze to Legend, by XP), **Gallery** of 500 shapes and **66 achievements**
- **Shape mode**: open a shape in the Gallery and clear 10 boards (Easy, Medium or Hard) to collect it; collected shapes can be replayed any time. Harder shapes open as you collect more
- **Daily challenge streak** (extends only when the daily board is cleared without losing a life), a 14-day activity strip, and an optional **daily reminder** notification (works while the app is installed or open in the background)
- **Profile** card in Settings (avatar, name, level, stars, key stats)
- Each mode keeps its own saved game, so "Continue" on the home screen only resumes the main game
- **Generator** tab: custom size (20–100 cells, up to 35 with Fill) and shape, with an in-app explanation. Unlocks at level 20; never changes your level or league

## Layouts
- **Phone** (under 860 px wide): floating bottom dock (Home in the middle) with a bubble that glides to the active tab, single column, top HUD bar in the game
- **Desktop** (860 px and wider): the same floating dock centred at the bottom, a two-column dashboard on the home screen, two-column Challenge / Leagues / Generator / Settings pages, wide grids for Gallery and Levels. The game screen has a side panel (difficulty, hearts, progress, Hint / Back / Restart with keyboard-shortcut chips) next to a large framed board. Boards use at most 96 px cells so small levels do not become giant
- Pages slide sideways in the direction of the tab you pick; segmented controls, sheets and grids animate softly (all disabled with `prefers-reduced-motion`)

## Accessibility
- Colour-blind friendly option (orange flash, ✓ on completed days) and a high-contrast option (thicker lines, pure black/white, borders)
- Keyboard play on desktop: ←/→ choose a snake, Enter taps it, H hint, U undo, R restart, Esc back. Focus outlines appear only for keyboard users
- Respects `prefers-reduced-motion`; no tap highlight or ripple on touch

## Offline / install
`sw.js` precaches the whole app shell (about 520 files, 3 MB of shape images included), so the game runs without a connection and can be installed from the browser (Settings shows an Install button when the browser offers it). **Bump `VERSION` in `sw.js` whenever you ship new files** so old caches are dropped.

## Run
`python -m http.server`, then open `http://localhost:8000` (the Web Worker, service worker and font need http, not file://), or push to GitHub Pages (workflow included).

## Notes
No sound and no vibration. The generator caps the per-snake search at 500 nodes and fill mode at 8 s so the browser never freezes. There is no online leaderboard.


## Credits

The 500 collectible shapes are silhouettes of general-purpose pictograms:

- [Material Icons](https://github.com/google/material-design-icons) by Google, Apache License 2.0 (`assets/shapes/LICENSE-material-icons.txt`)
- [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google, SIL Open Font License 1.1 (`assets/shapes/LICENSE-noto-emoji-OFL.txt`)

## Android host

The Android app (see the Arrow Zen Android repository) runs this exact web app inside a WebView and adds ads,
the daily reminder and system-bar colours through `window.AndroidBridge`. In a normal browser the bridge does not
exist and nothing in the page changes. The hooks live at the end of `game.js` (search for `AND`), the host contract is
documented in the Android README, and `window.azBack`, `window.azAdResult`, `window.azInterstitialDone` and
`window.azReminder` are the entry points the shell calls.

## Info section (Settings)
Fill in the `INFO` object in `game.js` when you are ready: `developer`, `email`, `website`, `privacy`, `terms`. Empty fields are not shown. Keep `INFO.version` equal to the app version.

## Saved data
Progress is kept in the browser's local storage for this site. It survives closing the browser and rebooting. It is lost only if you clear the site data, use a private window, or the browser evicts it; after your first cleared level the game asks the browser to treat its storage as persistent to avoid that. Install the page as an app (or use the Android / Windows apps) for the most robust storage.
