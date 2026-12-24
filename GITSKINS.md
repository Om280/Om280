# GitSkins notes

Checked on 6 December 2026 against gitskins.com/templates, /community-templates, /themes, /docs/themes, /readme-studio-tutorial and the `/api/section/*` cards.

## How GitSkins templates actually work

- **README templates** (`/templates`) are applied in README Studio (`/readme-builder`). You enter a username, pick a template, and then copy the Markdown or let GitSkins open a pull request on your profile repository.
- **Community templates** (`/community-templates`) are made in a builder that requires **Sign in with GitHub**. The page says templates are *"recipes, not code"*: you choose sections, their order, headings, a layout for each section, and a theme. **Headings are plain text, without links.**
- **Placeholder syntax: none is documented.** GitSkins fills a template from the viewer's GitHub username at render time. You can see this in its card URLs (`/api/section/stats?username=…&theme=…`). No `{{username}}`-style token appears anywhere, so this README does not invent one.
- **What this means:** custom SVG artwork (the hero and the animated activity graph) cannot travel inside a GitSkins community template. A template can carry only the *structure* and *theme*. This repository therefore has two deliverables:
  1. `README.md` and `assets/`: the full art-directed profile for the `Om280/Om280` profile repository.
  2. The recipe below, which rebuilds the same structure in the GitSkins builder.

The builder's form fields (name, description, category list, theme list) are behind sign-in, so I could not read them. The names and categories below are suggestions. Check them against the real form.

## Suggested community template

| Field | Suggestion |
| --- | --- |
| Name | **Duelist's Dossier** |
| Description | A minimal dark profile: type-led hero, projects as courtroom exhibits, one icon row and one activity block. Violet accent, inspired by Fontaine. |
| Category | Student profile (or *Portfolio*, whichever is closest in the form) |
| Theme | **Midnight** (indigo accent `#818cf8`, the closest free theme to Electro violet `#7772D9`). Fallback: **Dracula** (`#bd93f9`, Pro). |

> When I requested the `midnight` cards directly (`?theme=midnight`), they came back with a "GitSkins Pro preview" watermark, even though `/themes` lists Midnight as free. `github-dark` rendered without one. Check the free design in the builder's preview before you publish.

### Section recipe (plain-text headings, in order)

| # | Heading | GitSkins section | Layout notes |
| --- | --- | --- | --- |
| 1 | — | Hero | Name and one plain line, nothing else |
| 2 | — | About / intro | Two or three sentences |
| 3 | Projects | Projects | Three pinned repositories, text-first |
| 4 | Stack | Tech stack | One row of icons |
| 5 | Activity | Stats + Contribution heatmap | One block |

## Adding a future project

1. In `scripts/cards.mjs`, add a line to `cards`, e.g. `['D', 'MyApp', 'What it is', 'search']`. The last value picks the animated scene (`castle`, `palette` or `search`); add a function to `SCENES` for a new one. To change the stack box, edit `tools` (icons come from `assets/icons/<slug>.svg`, from simple-icons).
2. Run `node scripts/cards.mjs`. It writes `assets/cards/myapp.svg`.
3. In `README.md`, copy one exhibit block (card link, two-line description, stack line) and point it at the new card and repository.
4. The Activity graph needs nothing: the daily workflow picks up new repositories, stars and languages on its own.

## Publishing the profile README (manual, nothing is automatic)

1. Your profile repository `Om280/Om280` already exists. Its current README is the GitSkins starter text, including placeholder lines.
2. Copy into that repository: `README.md`, `assets/`, `scripts/` and `.github/workflows/stats.yml`. The page uses `assets/hero.svg`, `assets/icons/` and `assets/generated/activity.svg`.
3. Commit and push.
4. On GitHub, open **Actions → Refresh profile stats → Run workflow** once. After that it runs daily at 03:17 UTC. It commits only when the numbers change.
   - If the push step fails with a 403, go to **Settings → Actions → General → Workflow permissions** and choose **Read and write permissions**.
5. Open `github.com/Om280` in both light and dark mode to confirm.

## Submitting the community template

1. Go to `gitskins.com/community-templates` → **Start a template** → **Sign in with GitHub**.
2. Enter the name, description and category from the table above.
3. Add sections in the recipe order and type the headings exactly. Plain text only.
4. Choose the theme. Preview with `Om280`, then with a second username, to confirm nothing personal is baked in.
5. Check the free design for watermarks, then press **Publish**. That step is yours. Nothing here publishes on your behalf.

## Stats services checked

| Service | Result |
| --- | --- |
| `github-readme-stats.vercel.app` | 503 (public instance down) |
| `github-readme-activity-graph.vercel.app` | 402 |
| `streak-stats.demolab.com` | 200, custom colours work |
| GitSkins `/api/section/stats`, `/heatmap` | 200. Teal/green glow on free themes, watermark on `midnight` |

That is why `scripts/stats.mjs` renders the activity graph itself (with its Electro animation) from GitHub's public API and contribution calendar, in the README's own palette, with no third-party image service.
