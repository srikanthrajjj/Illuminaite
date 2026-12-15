# Contributing

1. **Prove before you promote.** Build new ideas inside Illuminaite or Inline first. A component moves here when a second screen needs it.
2. **Spec first.** `pnpm new` creates a `*.spec.md`. Agree purpose, props, states, accessibility and copy before building.
3. **Tokens first.** Add any new component tokens to `packages/tokens/src/semantic.tokens.json`. Never hard-code colours, sizes or durations.
4. **Every state has a story.** Default, hover, focus, disabled, loading, error, empty where they apply.
5. **Words are part of the component.** Mark default strings with `/* copy:<kind> */` so copy lint checks them.
6. **Add a changeset** (`pnpm changeset`) describing the change for product teams.
7. Run `pnpm check` before opening a pull request.
