# sleep-tight

Type-safe sleep utility with duration parsing and abort support.

## Commands

```bash
bun install          # Install dependencies
bun test             # Run tests
bun run check        # Format, lint, and type check
bun run test:mutation # Run mutation testing
```

## Project Structure

- `src/sleep.ts` - Main sleep function with AbortController support
- `src/schema.ts` - Zod schema for duration parsing
- `src/constructors.ts` - Duration constructors (ms, sec, min, hr)
- `src/units.ts` - Unit definitions and validation
- `src/types.ts` - TypeScript type utilities for duration strings

## Testing

Uses Bun's test runner with:

- Property-based testing via `fast-check`
- Mutation testing via `@stryker-mutator/core`

Tests use `withTimeout` wrappers to catch infinite-hang mutations quickly.
