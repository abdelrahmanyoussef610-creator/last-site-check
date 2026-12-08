# Patch: the pages card says one true thing, plus the light-theme row wash

Changed files: `fix.js`, `scan.js`, `site.css`, `test/ui.js`. Nothing else in the tree moves.
Not deployed, not pushed.

## fix.js - the pages card

The old card took every page it had not edited and printed it under **"Pages not in the pack:"**.
That list also caught the pages the pack *did* read and found nothing to add to, so five read
pages sat under an excluded heading, under a tick that said "Fix the other 5 pages of this site
too", with no reason beside them.

Which side was wrong: the heading. Those pages were read and are part of what the pack covers.
The card now prints three groups, and every page appears in exactly one of them:

- **the files in the pack** - page URL plus the file name written for it (edited pages only);
- **"Read, and nothing was missing:"** - pages that were read whole and needed no change;
- **"Pages not in the pack:"** - only pages that really are out, each with its reason:
  past the page limit, too big to read, no source available, answered 4xx/5xx, not HTML,
  or unreachable.

A page is never in the second and third group at once. The card is hidden when it has nothing
to say. Arabic and English strings both updated.

## scan.js - the deep-check consent survives a language switch

The "I own this site or have permission to check it" tick was rebuilt empty on every redraw, so
switching language dropped it and disabled the deep-check button again. It now survives a redraw
for the same site in the same session. A scan of a *different* site starts clean, because the
consent was given for one site.

## site.css - one added line

    [data-theme="light"] .fx-multi{background:var(--wash2);border-color:var(--line2)}

On the paper theme the multi-page row was `rgba(255,255,255,.03)`, i.e. white on cream: invisible,
so only its border said "row". It now uses the paper theme's own wash token. Dark room is unchanged.

**Caveat for whoever applies this:** the delivered `site.css` is the file currently live on the
site plus that one line. If your working copy of `site.css` is older than the live file, dropping
this file in would revert work that is already deployed. Safer: apply just that single line to the
`site.css` you hold. The other three files are meant to be taken whole.

## test/ui.js

Adds assertions for the card grouping (a read-but-clean page is in the included half and never
under the excluded heading; a 404 page is under the excluded heading with "answered 404"; a clean
site claims no page excluded) and for the consent box (it enables the deep button, survives a
language switch, and clears for a different site).

`NODE_PATH=/tmp/mods/node_modules node test/run.js` -> 180 passed, 0 failed.
