# Skill updates for the website's Keep

The Keep (the private side of the site) reads `register.json` from Drive and writes captured ideas to
`Site Inbox.json`. Paste the two sections below into the skills in claude.ai so the agent keeps them in step.

## 1. Add to BOTH `capture-idea` and `idea-to-concept`

```markdown
## Export for the website (after every Register write)

The website's private dashboard reads a JSON copy of the Register from Drive. After any update to the
Register sheet, in the same turn:

1. Read `Register` A1:M200 again (so the export matches what was just written) and note the revision.
2. Write `register.json` to the ideas root (`H:\My Drive\06 Projects & Dev\04 Ideas\register.json`),
   replacing the old file, with `device_commit_files`. UTF-8, no BOM.
3. Shape, one object per Register row, in sheet order:

   {
     "exportedAt": "<now, ISO 8601 UTC>",
     "source": "https://claude.ai/artifact/BXvTiwgvySQUkNyp3hvYHz",
     "registerRevision": <revision>,
     "projects": [
       {
         "project": "<A>", "focus": "<B>", "stage": "<C>", "category": "<D>",
         "nextAction": "<E or null>", "vision": "<F or null>",
         "costLow": <G as a number or null>, "costHigh": <H as a number or null>,
         "timeToFirstVersion": "<I or null>", "commercialPotential": "<J or null>",
         "lastUpdated": "<K as YYYY-MM-DD or null>",
         "conceptPack": <L: {"label": "...", "url": "..."} for a link, {"label": "..."} for plain text, null if blank>,
         "folder": "<M or null>"
       }
     ]
   }

4. Numbers are bare numbers (2177, not "€2,177"). Blank cells are null, never "".
5. Do not mention the export in the reply unless it failed.
```

## 2. Add to `capture-idea` only

```markdown
## Ideas captured on the website

Eoin can jot ideas into the website, which saves them to `04 Ideas/Site Inbox.json`:
`{ "items": [ { "id", "text", "capturedAt" } ] }`.

At the Sunday check-in, or when he says "file the site inbox":

1. Read `Site Inbox.json` (skip silently if it does not exist or has no items).
2. For each item, follow the normal steps above: check the Register for the same idea under another name,
   otherwise add one Inbox row. Use `capturedAt` only to tell old items from new; "Last updated" is today.
3. Do not edit or delete `Site Inbox.json`. Eoin clears filed items from the website.
4. Reply with one line listing what was filed and what was skipped as already in the Register.
```
