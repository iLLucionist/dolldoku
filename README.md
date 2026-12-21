# Dollhouse Doku

A procedurally generated, tilt-shift, isometric murder-mystery logic puzzle (working title).
SvelteKit 3 · Svelte 5 · Threlte · Three.js · TypeScript.

- Start with [CLAUDE.md](CLAUDE.md) and the [docs](docs/README.md).
- Needs Node.js (LTS, see `.nvmrc` once PBI-004 adds it) and Yarn 4 via Corepack:
  `corepack enable`, then `yarn install`. Never npm.

| Task                           | Command        |
| ------------------------------ | -------------- |
| Dev server                     | `yarn dev`     |
| Build (static SPA in `build/`) | `yarn build`   |
| Preview the build              | `yarn preview` |
| Tests                          | `yarn test`    |
| Type-check                     | `yarn check`   |
| Lint                           | `yarn lint`    |
| Format                         | `yarn format`  |
