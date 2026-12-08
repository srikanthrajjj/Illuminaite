# 0001: Foundations of the slice

Date: 2026-12-08 · Status: accepted

- **Code-first, no Figma for now.** Storybook is the design reference. Figma can read the same token JSON later.
- **DTCG tokens + Style Dictionary 5**, emitted as `var()` chains so brand, mode and density switch at runtime.
- **React Aria Components** for behaviour and accessibility; all visuals from tokens.
- **Plain CSS with tokens** (one stylesheet per package). A Tailwind v4 theme bridge was deferred: mapping token names onto Tailwind's own variable names would create self-referencing variables. Apps can still use Tailwind with arbitrary values like `bg-(--color-surface-base)`.
- **AI behind adapters.** UI components depend on a `Suggester` function and plain text streams, never a vendor SDK. The Claude adapter lives in `@illuminaite/voice/claude` (server only), using `claude-opus-5-5` at low effort with structured output.
- **Placeholder brand values.** Illuminaite uses cobalt and Geist; Inline uses ember and Manrope. Replace with confirmed brand assets.
