# Contributing to Tò He Studio

Thank you for helping grow **Tò He Studio**! We welcome contributions across Three.js 3D figurines, cultural headwear/props, shader & lighting polish, localization, game challenges, accessibility, and documentation.

---

## Local Setup

Requires **Node.js 22+** and **npm 10+**.

```bash
git clone https://github.com/nguyenthanhthe/to-he-craft.git
cd to-he-craft
npm ci
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Required Checks Before Submitting

Every change must pass all four checks with zero errors or warnings:

```bash
npm test                               # Unit & contract test suite
npx next typegen && npx tsc --noEmit   # Strict TypeScript check
npm run lint                           # ESLint check
npm run build                          # Static export + bundle secret scan
```

---

## Where to Contribute

- **New 3D Figurines:** Add metadata in `src/studio/worldCatalog.ts` and procedural Three.js geometry in `src/game/engine/tohe3d/worldFigurines.ts` (using `createClayMaterial` channels `primary`, `secondary`, `red`, `jade` so multi-part dough painting works automatically).
- **New Cultural Headwear & Props:** Add metadata in `src/studio/worldCatalog.ts` and 3D mesh builders in `src/game/engine/tohe3d/worldAccessories.ts`.
- **UI & Localization:** Update `src/studio/copy.ts` and keep key parity across all supported languages.
- **Shaders & Lighting:** Refine `src/game/engine/tohe3d/clayMaterials.ts` and `ToHe3DStudio.ts` while preserving smooth mobile WebGL performance.
- **Game Mechanics & Tests:** Keep game state transitions pure in `src/game/engine/` and add unit tests in `tests/` registered in `scripts/run-atelier-tests.mjs`.

---

## Guidelines

- **Static-Export Only:** Keep the app 100% static (`output: "export"`). Do not introduce server-side secrets or required runtime backends.
- **Accessibility:** Maintain keyboard navigation, `aria-*` semantics, focus rings, and `prefers-reduced-motion` support.
- **Licensing:** New project source-code contributions are licensed under **Apache-2.0** (see [LICENSE](./LICENSE)). Identify any third-party material and its terms.
