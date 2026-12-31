# Archive of the demo

The user interface that the owner approved for «مستر اُ», kept as a visual reference for phase 4 of
[the plan](../superpowers/plans/2026-12-31-mro-storefront.md). Nothing in this repository imports, builds, lints or tests
it. Delete the folder when phase 4 is closed: it stands in one commit of its own.

It is a copy of the tracked files of the demo, with these differences:

- The Peyda fonts are left out, because their licence does not allow a public copy. Vazirmatn stands in, so letters are a
  little wider or narrower than in the approved demo.
- The key of the Neshan map is the text `NESHAN_WEB_KEY_PLACEHOLDER`: the map of the address sheet stays empty.
- Phone numbers, the email address and the address of the shop are placeholders. Names, prices, reviews and orders were
  invented for the demo and are no facts about the shop.

## Run it

```bash
cd docs/demo-archive
pnpm install --ignore-workspace --frozen-lockfile
pnpm exec next build
npx --yes serve@14 out -l 4173
```

The build loads Vazirmatn from Google Fonts. The sample customer has the phone number `09123456789`, the password `123456`
and the code `1234`; `?demo=slow`, `?demo=error` and `?demo=offline` show the other states.
