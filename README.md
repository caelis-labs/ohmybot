# Caelis Bot

The English and Simplified Chinese site at https://ohmybot.si hosts the landing page, documentation and download catalogue. Update `src/data/release.json` from the [stable manifest](https://releases.caelis.dev/caelis-bot/latest.json) when refreshing the catalogue. The download endpoints resolve live release metadata independently.

## Development

Use Node.js 22.16 or newer (minimum 22.12).

```sh
npm ci
npm run check
npm run build
npm run verify
npm run dev
```

`npm run verify` checks the download handlers, installer, both locales, internal links, the workspace demo, release metadata, artwork and the 20 KB script budget.

## Product story

The landing page shows how different harness runtimes can handle conversation and background work. The three desktop tasks open the Night Radio demo. Inspect the saved brief, change the title and palette in the simulated A2UI reply, confirm and export a 1200 × 1200 PNG. The demo uses fictional data and client-side rendering. It never calls a model, starts a Worker or submits the title to a server. Only the palette ID can persist on explicit opt-in. Start over clears it.

- `src/components/ProductDemo.astro` and `src/scripts/workbench.ts` own the demo and export.
- `src/pages/coast-[scene].svg.ts` generates the day and night landscapes and three cover variants at build time.
- `src/data/bot-content.json` and `src/data/guides.json` contain the bilingual product copy and guides. Keep the first four workspace sections aligned with the feature links.
- The page respects reduced motion. Without JavaScript, descriptions, documentation and platform links are available.

## Analytics

No third-party analytics script is loaded by default. The page emits a provider-agnostic `caelis:track` CustomEvent and calls `window.plausible(name, { props })` or `window.umami.track(name, props)` when either is present.

Events: `download_cta`, `download_click`, `linux_copy`, `theme_toggle`, `scroll_depth`.

Inject the chosen provider in `SiteLayout.astro` or an edge-injected script. Download redirects should also be counted at the resolver/edge so a navigation does not lose the event. Do not send PII, full URLs or clipboard content.

## Brand assets

- `public/favicon-32.png` (32×32), `public/favicon-64.png` (64×64), `public/apple-touch-icon.png` (180×180)
- `public/og-cover.jpg` and `public/og-cover-zh.jpg` (1200×630, <200 KB)
- `public/assets/bot/companion-idle-600.webp` and `chat-avatar.png` — released character artwork; see `public/assets/bot/PROVENANCE.md`, `ATTRIBUTION.md` and `LICENSE.md`.
- `src/assets/brand/bot-icon-source.png` is the original 1254×1254 source used to derive the favicons; it is not copied to `public/` and must not be reintroduced as the header logo or OG image.

## Downloads

`npm run dev` includes a development-only Vite bridge to the same handlers used by Pages Functions. It handles GET/HEAD for the known download routes; static production output still relies on Cloudflare Pages Functions. No package bytes pass through the site.

macOS resolves the current public manifest and checks the named artifact with HEAD, including its declared length, before redirecting directly to R2. Invalid metadata, missing artifacts and timeouts return 503 without an unverified redirect. `?asset=checksum` resolves the checksum file. Windows and Linux retain their index-based resolvers. See `functions/download/` and `scripts/*-download.test.mjs`.

The platform CTA updates its label and href on the client. Without JavaScript, or on mobile/unknown devices, it opens the localized download catalogue instead of guessing a desktop OS.

## Cloudflare Pages

- Official repository: `caelis-labs/ohmybot`
- Documented production branch: `main`
- Build: `npm run build`, output: `dist`
- Domains: `ohmybot.si`, `www.ohmybot.si`
- `public/_routes.json` limits Functions to the download routes; marketing pages remain static.

GitHub Actions builds pushes and PRs without a publishing step. Git-connected Cloudflare Pages deploys independently. Verify live branch deployment rules before pushing.

## Browser check

Run the production build locally with `npm run preview -- --port 4383`. In a separate terminal, use a fresh Playwright CLI session to test the two languages, note recall, palette persistence, split pane, editing, PNG download, theme and navigation.

```sh
playwright-cli -s=ohmybot-test open http://127.0.0.1:4383/
playwright-cli -s=ohmybot-test run-code --filename=scripts/workspace-smoke.js
playwright-cli -s=ohmybot-test close
```

## Product reference

Use the Bot repository’s `docs/product.md` for session, delegation and approval behavior. Check `docs/development.md` for A2UI support. Chat and Workers can use different runtime configurations. A launched task stays on its original runtime. Available tools and permission handling depend on the runtime.

## Independent documentation

The Bot site owns the bilingual guides rendered by `GuidePage.astro`. Navigation and legacy redirects stay on this site. Update guides alongside verified product changes. `/install.sh` is a static copy of the official bootstrap pinned by a SHA-256 test. Refresh it from the official release source when the bootstrap changes. It is excluded from Functions routing.

## License

Code inherits Apache-2.0 from the original website. See the repository’s LICENSE and the attribution files in `public/assets/bot/`.
