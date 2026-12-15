# 0002: Neon green, dark-first, one-colour theme engine

Date: 2026-12-08 · Status: accepted

- **Brand:** Illuminaite is neon green (`#39FF88` placeholder until the exact hex is confirmed).
- **Dark-first:** neon fails contrast as text or fill on white, so the neon itself is used on near-black surfaces (with near-black text on neon buttons, about 15:1). Light mode uses a deeper green from the same scale (about 5.7:1 with white text).
- **Theme engine:** brands are generated from one seed in OKLCH (`src/engine.js`): 11 accent steps, 16 tinted neutrals, text-on-accent chosen by measured contrast, radius scale. Tests prove arbitrary seeds stay accessible.
- **Effects layer:** glass, glow and shadows use `color-mix()` so they follow the brand and mode automatically.
- **Modern AI look:** glass surfaces with gradient hairlines, agent ring that turns while working, travelling edge light while streaming, shimmer while thinking. All motion stops under reduced-motion. No sparkle icons or purple gradients.
