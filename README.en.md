# Misty Design System

[Español](README.md) · **English**

**Misty** is a technology-agnostic design system whose visual identity combines **light, frosted glass** (inspired by Windows 7 Aero), **subtle physical hierarchy through elevation** (inspired by Material Design) and a **layered translucent color system** (inspired by Arco Design): 10-step palettes plus fills, borders and tints with alpha.

**[Live demo](https://taoreta-ed.github.io/misty/)**

![Misty welcome screen on the Milky Way background](docs/images/lab-milkyway-light.png)

---

## Screenshots

The lab's welcome screen on its six backgrounds, and each group of components. Regenerate them with `pnpm screenshots`.

| Misty Sky | Frosted Meadow |
| --- | --- |
| ![Misty Sky](docs/images/lab-sky-light.png) | ![Frosted Meadow](docs/images/lab-meadow-light.png) |
| **Geometric Grid** | **Clean Neutral** |
| ![Geometric Grid](docs/images/lab-grid-light.png) | ![Clean Neutral](docs/images/lab-neutral-light.png) |
| **Milky Way** | **8-bit Day** |
| ![Milky Way](docs/images/lab-milkyway-light.png) | ![8-bit Day](docs/images/lab-pixel-light.png) |

**Color**

![Color](docs/images/01-color-light.png)

**Surfaces and elevation**

![Surfaces and elevation](docs/images/02-superficies-y-elevacion-light.png)

**Buttons**

![Buttons](docs/images/03-botones-light.png)

**Input controls**

![Input controls](docs/images/04-controles-de-entrada-light.png)

**Select**

![Select](docs/images/07-seleccion-light.png)

**Dialog**

![Dialog](docs/images/08-dialogo-light.png)

**Badges**

![Badges](docs/images/05-badges-light.png)

**In context**

![Composed panel and native form](docs/images/06-en-contexto-light.png)

### Dark mode

Night versions of the same backgrounds. *8-bit Day* becomes **8-bit Night**.

| Misty Sky | Milky Way |
| --- | --- |
| ![Misty Sky (dark mode)](docs/images/lab-sky-dark.png) | ![Milky Way (dark mode)](docs/images/lab-milkyway-dark.png) |
| **8-bit Night** | **Frosted Meadow** |
| ![8-bit Night (dark mode)](docs/images/lab-pixel-dark.png) | ![Frosted Meadow (dark mode)](docs/images/lab-meadow-dark.png) |
| **Geometric Grid** | **Clean Neutral** |
| ![Geometric Grid (dark mode)](docs/images/lab-grid-dark.png) | ![Clean Neutral (dark mode)](docs/images/lab-neutral-dark.png) |

<details>
<summary>Components in dark mode</summary>

**Color**

![Color (dark mode)](docs/images/01-color-dark.png)

**Surfaces and elevation**

![Surfaces and elevation (dark mode)](docs/images/02-superficies-y-elevacion-dark.png)

**Buttons**

![Buttons (dark mode)](docs/images/03-botones-dark.png)

**Input controls**

![Input controls (dark mode)](docs/images/04-controles-de-entrada-dark.png)

**Select**

![Select (dark mode)](docs/images/07-seleccion-dark.png)

**Dialog**

![Dialog (dark mode)](docs/images/08-dialogo-dark.png)

**Badges**

![Badges (dark mode)](docs/images/05-badges-dark.png)

**In context**

![Composed panel and native form (dark mode)](docs/images/06-en-contexto-dark.png)

</details>

---

## Quick start

Requirements: `Node.js` (v20+) and `pnpm`.

```bash
# Install the monorepo dependencies
pnpm install

# Build the tokens and start the visual lab at http://localhost:5173
pnpm dev

# Build only the tokens (palettes + W3C DTCG JSON -> CSS / JSON)
pnpm tokens:build

# Check WCAG AA contrast for text on glass
pnpm tokens:check

# Full build: tokens + contrast + lab
pnpm build

# Automated tests (after pnpm build)
pnpm test

# Regenerate the screenshots in docs/images/ and the social image (after pnpm build)
pnpm screenshots
```

Tests and screenshots use Playwright. The first time, install its browsers with `pnpm exec playwright install chromium webkit`.

---

## Using Misty in another project

```bash
pnpm add @misty-ds/web @misty-ds/tokens
```

```js
import '@misty-ds/tokens/css';   // --misty-* variables (required)
import '@misty-ds/tokens/fonts'; // Figtree + JetBrains Mono (optional)
import '@misty-ds/web';          // registers <misty-surface>, <misty-button>, …
```

Light is the default theme. For dark, set `data-theme="dark"` on `<html>` or on any container ([details](docs/tokens.md#7-modo-oscuro)).

> Dark mode and the `missing-message` attribute are available since `0.3.0`. Changes in each version: [tokens](packages/tokens/CHANGELOG.md) and [web](packages/web/CHANGELOG.md) (in Spanish).

To try changes without publishing, link the local monorepo from the other project (run `pnpm tokens:build` here first):

```bash
pnpm add link:../misty/packages/web link:../misty/packages/tokens
```

---

## Publishing a version

The `@misty-ds/tokens` and `@misty-ds/web` packages are published to npm under the `misty-ds` organization, always with the same version. While on `0.x`, any *minor* version may break the API ([what is stable](docs/api.md)).

```bash
pnpm version:packages minor   # or patch; bumps both packages
# In both CHANGELOG.md files, replace "Sin publicar" with the new version
pnpm build && pnpm test       # automated tests
pnpm release:check            # build + contrast + dry run of what would be published
git commit -am "release: v0.8.0"   # before publishing: pnpm requires a clean git tree
pnpm release                  # publishes to npm (requires `npm login`)
git tag v0.8.0 && git push origin main v0.8.0
```

`pnpm publish` replaces `workspace:^` with the real version and, before packing (`prepack`), builds the tokens and generates the types.

The demo is deployed separately: run the *Deploy lab to GitHub Pages* workflow ([deploy-lab.yml](.github/workflows/deploy-lab.yml)) by hand from the *Actions* tab on GitHub.

---

## Project structure

```text
misty/
├── packages/
│   ├── tokens/     # W3C DTCG source of truth + palette generator + Style Dictionary v4
│   └── web/        # Form-associated Lit Web Components (@misty-ds/web)
├── apps/
│   └── lab/        # Landing page and interactive visual lab built with Vite (@misty-ds/lab)
├── tests/          # Automated tests (Playwright)
├── scripts/        # Automated lab screenshots (Playwright)
└── docs/           # Living design system documentation (docs-as-code)
```

---

## Documentation

The detailed docs are in Spanish for now.

- [Design principles](docs/design-principles.md): visual pillars, glass aesthetics and a *Do's & Don'ts* guide.
- [Agnostic architecture](docs/architecture.md): how tokens, specs and adapters are separated (Web and future Rust support).
- [Design tokens](docs/tokens.md): 10-step palettes, translucent semantic layers, glass parameters and the calibration flow.
- [Public API](docs/api.md): what is stable, what may change and what is internal.
- [Component spec](docs/components.md): anatomy, variants, states and accessibility contracts of the base components.
- [Testing](docs/testing.md): automated tests, visual comparison and a checklist for phones.
- [Roadmap](docs/roadmap.md): phased plan (typography, background generator and a native Rust target).

---

## License

[MIT](LICENSE) © 2026 Eduardo Castro
