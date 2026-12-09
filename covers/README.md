# Blog covers

Every business-owner post gets a hand-drawn cover: plain HTML/CSS, rendered to
an image. No AI image generation, and no label or caption drawn on the image
(the article adds an "Illustration." caption under it).

## Draw one

1. Look at two or three files in `examples/` for the style, then write
   `covers/new/<slug>.html`. Start it with:

   ```html
   <!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="../base.css"><link rel="stylesheet" href="../kit.css"><style>
   /* this cover's own classes */
   </style></head><body>
   ...
   <div class="mark"><i>LF</i>LogicFolds</div>
   </body></html>
   ```

2. Render it, then open `covers/out/<slug>.jpg` and look at it. Fix anything
   clipped, overlapping or empty and render again:

   ```bash
   python3 scripts/render-cover.py covers/new/<slug>.html <slug> "<alt text>"
   ```

3. Attach it to the post:

   ```bash
   python3 scripts/render-cover.py covers/new/<slug>.html <slug> "<alt text>" --push
   ```

   This commits the two files to branch `claude/cover-<slug>` (with
   `[skip netlify]`, so no deploy), pushes it, and prints one
   `select public.attach_cover_from_repo(...)` statement. Run that statement,
   unchanged, through the Supabase connector's `execute_sql`. The
   `attach-cover` Edge Function then fetches the files from GitHub at that
   commit, uploads `<slug>.webp` and `<slug>.jpg` to the `blog-images` bucket
   and sets `posts.image` and `posts.image_alt`. A few seconds later
   `select status, error from public.cover_uploads where slug = '<slug>'`
   should say `done`.

   On a machine with `COVER_UPLOAD_SECRET` set you can use `--upload` instead,
   which sends the files straight to the Edge Function.

`covers/new/` and `covers/out/` are scratch and gitignored.

## Rules

- Canvas is 1200x630 CSS pixels (`base.css` fixes it). Keep everything at least
  40px from the edges, and keep the bottom-right corner clear for the
  LogicFolds mark.
- Show the post's idea as a believable screen or object a business owner would
  recognise: a phone thread, an invoice, a job board, a calendar, a report, a
  checklist, connected cards. Pick a layout different from the last few posts.
- Use the palette in `base.css` (cream, white cards, blue accent, green/amber/red
  only for status). Reuse `kit.css` classes (`.card`, `.tag`, `.phone`,
  `.screen`, `.bub`, `.btn`, `.row`, `.chk`, `svg.wire` and so on).
- Names, amounts and dates are made-up examples, like a mock-up. Never draw a
  result or claim about LogicFolds (no "saved 5 hours", no percentages, no
  client names). No real brand or software logos.
- Short text only; nothing may be clipped or overflow a card. Check the render.
- Alt text describes what the picture shows in one plain sentence (10-300
  characters).
