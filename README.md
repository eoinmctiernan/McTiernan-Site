# McTiernan site

Public site (CV, projects, woodwork, restorations, music, photography) plus a private dashboard, "the Keep".

- **Stack:** Astro (static pages) + a React app for `/keep`, hosted on Firebase Hosting (`mctiernan-house`).
- **Old site:** the single-page version is kept at the `v1-static` tag.

## Run it

```
npm install
npm run dev        # http://localhost:4321  (the Keep with made-up data: /keep?demo)
npm run build      # output in dist/
npm run deploy     # build, then deploy hosting + Firestore rules
```

Copy `.env.example` to `.env` and fill in the Firebase web config first. Those values are public
identifiers; what protects the data is `firestore.rules`.

## Where things live

| What | Where |
| --- | --- |
| CV text | `src/data/cv.ts` |
| Music tracks | `src/data/music.ts` |
| Photos, woodwork, restorations | drop image files into `src/assets/media/...`; they are resized at build |
| Shield menu and its drawings | `src/components/Shield.astro`, `src/components/Charge.astro` |
| Colours and type | `src/styles/global.css` |
| Switches, cursor, tilt, runaway Contact | `src/scripts/play.ts` |
| The Keep | `src/keep/` |

## How the Keep gets its data

| Data | Source | Access |
| --- | --- | --- |
| Projects (the board, timeline) | `register.json` in Drive `04 Ideas`, exported by the Claude agent from the Project Register | read in the browser with the Google sign-in token |
| Project files (concept packs, visuals) | each project's folder in Drive `04 Ideas` | same |
| Captured ideas | `Site Inbox.json` in Drive `04 Ideas`, created by the site | the agent reads it at the Sunday check-in |
| Tasks and journal | Firestore `notes/{project}` | owner only |
| Published project cards | Firestore `published/{project}` | public read, owner write |
| Hidden photos | Firestore `site/gallery` | public read, owner write |

Only the account named in `firestore.rules` gets in. The register format is shown in
`tools/register-export.example.json`; the text to add to the agent skills is in `tools/agent-skill-updates.md`.
