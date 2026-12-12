# Murdle Print Helper

A Chrome extension that turns the daily [Murdle](https://murdle.com/) puzzle into a printable, book-style, Letter-sized sheet you can solve with a pencil.

One click on the toolbar button opens today's Murdle (or uses the tab you're on), reads the puzzle, lays it out for paper and opens the print dialog.

## What gets printed

- The puzzle's title, date and intro
- A card for every suspect, weapon, location and, on days that have them, motive, with the same details and attributes the site shows
- The clues and evidence
- Fingerprints, when a clue refers to one: the print found at the scene and each suspect's recorded print
- Statements, on days that have them (Murdle's HELP link is left out)
- A staircase logic grid like the one in the Murdle books
- Who? How? Where? Why? answer lines

## Install

The extension isn't in the Chrome Web Store. Load it unpacked:

1. Download this repository (Code → Download ZIP and unzip it, or `git clone` it).
2. In Chrome, go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the folder that holds `manifest.json`.
5. Pin **Murdle Print Helper** to the toolbar if you like.

After updating the files, click the reload icon on the extension's card in `chrome://extensions`.

## Use

Click the toolbar button. On murdle.com it uses the current tab; anywhere else it opens murdle.com in a new tab. It waits for the day's puzzle to finish generating, builds the printout and opens the print dialog.

Close the print dialog to get to the preview and its toolbar (top right of the page):

| Button | What it does |
| --- | --- |
| Rebuild | Reads the puzzle again and redraws the printout |
| Preview | Shows or hides the printout over the page |
| Pick | Click an element in the preview to hide it; Shift+click to start a new page there. Alt+click anything on the live Murdle page to copy it into the printout |
| Undo | Reverses the last pick |
| Grayscale icons | Prints the emoji icons in gray, for black-and-white printers |
| Print | Opens the print dialog |
| Close | Removes the preview and toolbar |

To stop at the preview instead of opening the print dialog right away, set `AUTO_PRINT` to `false` near the end of `helper.js`.

## How it works

- `background.js` handles the toolbar click and injects `helper.js` into the page's own JavaScript context, so it can use Murdle's functions.
- `helper.js` reads each card by calling Murdle's own card code and putting the page back straight away, before the browser redraws, so nothing changes on screen and the text matches the site exactly. Fingerprints come from Murdle's puzzle data. It then builds the printout in the page with print-only CSS.

The extension asks only for permission to run scripts on murdle.com. It doesn't collect or send any data.

## Limits

It reads Murdle's page as it is built today. If the site changes how its puzzles are put together, parts of the printout may go missing until the helper is updated.

## Credit

Murdle is created by [G. T. Karber](https://gtkarber.com). This extension isn't affiliated with Murdle; it only reformats the free daily puzzle for printing at home. Get the [Murdle books](https://murdle.com/book) for more.
