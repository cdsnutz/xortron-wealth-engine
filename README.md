# Xortron Wealth Engine

## What this repository is

This repository holds the source for **Xortron Wealth Engine**. The statements below are
taken from the files in this tree; nothing here is inferred from the repository name.

## Stack and layout

Detected stack: **node**. Tracked files: **145**.

| Path | Role |
| --- | --- |
| `.gitignore` | support |
| `.npmrc` | support |
| `AGENTS.md` | agent contract |
| `CLAUDE.md` | documentation |
| `README.md` | documentation |
| `base44/config.jsonc` | support |
| `base44/entities/Deployment.jsonc` | support |
| `base44/entities/LedgerEntry.jsonc` | support |
| `base44/entities/Patent.jsonc` | support |
| `base44/entities/PotentialOpportunity.jsonc` | support |
| `base44/entities/User.jsonc` | support |
| `base44/entities/VaultEntry.jsonc` | support |
| `base44/entities/WealthManifest.jsonc` | support |
| `base44/entities/WealthVector.jsonc` | support |
| `base44/functions/analyzeWealthVector/entry.ts` | support |
| `base44/functions/binanceBridge/entry.ts` | support |
| `base44/functions/discoverAsymmetry/entry.ts` | support |
| `base44/functions/minePainSignals/entry.ts` | support |
| `base44/functions/pushWealthManifest/entry.ts` | support |
| `base44/functions/runMorningSweep/entry.ts` | support |
| `base44/mcp/config.json` | support |
| `base44/shared/vectorScore.ts` | support |
| `base44/workflows/Hourly Wealth Manifest.jsonc` | support |
| `base44/workflows/Morning Asymmetry Sweep.jsonc` | support |
| `base44/workflows/Pain Mine.jsonc` | support |
| `components.json` | support |
| `eslint.config.js` | source module |
| `index.html` | support |
| `jsconfig.json` | support |
| `package-lock.json` | support |
| `package.json` | manifest |
| `postcss.config.js` | source module |
| `railway/signer/README.md` | documentation |
| `railway/signer/package.json` | support |
| `railway/signer/server.js` | support |
| `src/App.jsx` | support |
| `src/api/base44Client.js` | support |
| `src/components/AuthLayout.jsx` | support |
| `src/components/GoogleIcon.jsx` | support |
| `src/components/MfaFlow.jsx` | support |
| `src/components/MfaManage.jsx` | support |
| `src/components/MfaMethodSetup.jsx` | support |
| `src/components/MfaParts.jsx` | support |
| `src/components/ProtectedRoute.jsx` | support |
| `src/components/ScrollToTop.jsx` | support |

## Modules

`package.json` declares **65** runtime dependencies and scripts: `dev`, `build`, `lint`, `lint:fix`, `typecheck`, `preview`.

Runtime dependencies: `@base44/sdk`, `@base44/vite-plugin`, `@hello-pangea/dnd`, `@hookform/resolvers`, `@radix-ui/react-accordion`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-aspect-ratio`, `@radix-ui/react-avatar`, `@radix-ui/react-checkbox`, `@radix-ui/react-collapsible`, `@radix-ui/react-context-menu`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-hover-card`, `@radix-ui/react-label`, `@radix-ui/react-menubar`, `@radix-ui/react-navigation-menu`, `@radix-ui/react-popover`, `@radix-ui/react-progress`, `@radix-ui/react-radio-group`, `@radix-ui/react-scroll-area`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-slider`, `@radix-ui/react-slot`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-toast`, `@radix-ui/react-toggle`, `@radix-ui/react-toggle-group`.

Source files: **119** JavaScript/TypeScript files.

| Source |
| --- |
| `base44/functions/analyzeWealthVector/entry.ts` |
| `base44/functions/binanceBridge/entry.ts` |
| `base44/functions/discoverAsymmetry/entry.ts` |
| `base44/functions/minePainSignals/entry.ts` |
| `base44/functions/pushWealthManifest/entry.ts` |
| `base44/functions/runMorningSweep/entry.ts` |
| `base44/shared/vectorScore.ts` |
| `eslint.config.js` |
| `postcss.config.js` |
| `railway/signer/server.js` |
| `src/App.jsx` |
| `src/api/base44Client.js` |
| `src/components/AuthLayout.jsx` |
| `src/components/GoogleIcon.jsx` |
| `src/components/MfaFlow.jsx` |
| `src/components/MfaManage.jsx` |
| `src/components/MfaMethodSetup.jsx` |
| `src/components/MfaParts.jsx` |
| `src/components/ProtectedRoute.jsx` |
| `src/components/ScrollToTop.jsx` |
| `src/components/Shell.jsx` |
| `src/components/UserNotRegisteredError.jsx` |
| `src/components/command/CapitalFlow.jsx` |
| `src/components/command/PendingMvpQueue.jsx` |
| `src/components/command/VectorQueue.jsx` |

## Run and verify

```bash
git clone https://github.com/cdsnutz/xortron-wealth-engine.git
cd xortron-wealth-engine
npm install
npm test
```

Full deployment instructions are in `DEPLOYMENT.md`.

## What is NOT implemented

Verified absent from this tree: no container build (`Dockerfile`) is present; no CI pipeline is configured; no SQL schema is committed; no automated tests are committed.
This repository implements the seed's declared scope and nothing beyond it. Any
capability named in the blueprint but not present as a file here is not built, and
this README does not claim it.

## Provenance

- Repository: `cdsnutz/xortron-wealth-engine`
- Generated: 2026-12-07 from a clone of this repository

## Documentation

- `DEPLOYMENT.md` — clean-machine install, run and verification
- `AGENTS.md` — module map, invariants and the test command for automated contributors
- `dossier/` — business dossier where one is present in this tree
