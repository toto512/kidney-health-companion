# Food photo picker

Finds up to 3 public domain or CC0 photos on Wikimedia Commons for each of 111 plain foods that still show an icon (dishes, sauces and takeout are skipped), then builds one page to pick from. No keys, no cost. Needs Node 18 or newer.

Run steps (Windows, in the app folder):

1. `git fetch origin claude/food-photo-picker`
2. `git checkout claude/food-photo-picker`
3. `node scripts/photo-picker/find-food-photos.mjs` (takes about 3 to 5 minutes; it prints one line per food)
4. `start photo-picker-out\index.html`
5. In the page, click one photo per food, or leave "None of these". Click "Save my choices".
6. Send me `picks.json` (it lands in your Downloads folder).

Notes
- Only licences read by Commons as Public domain or CC0 are offered. Check the source link when unsure; a photo can still be the wrong food.
- `photo-picker-out/` is scratch output. Do not commit it.
- Foods and search words are in `food-photo-gaps.json`. Edit the `query` of a food to search differently, then rerun.
