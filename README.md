# sleep-tight

Type-safe sleep utility for TypeScript with duration parsing and abort support.

## Installation

```bash
bun install
```

## Usage

```typescript
import { sleep, ms, sec, min, hr } from "./src";

// Using constructors
await sleep(ms(100));
await sleep(sec(1));
await sleep(min(5));
await sleep(hr(1));

// Using string literals (type-safe)
await sleep("100ms");
await sleep("1s");
await sleep("5m");
await sleep("1h");

// With AbortController
const controller = new AbortController();
setTimeout(() => controller.abort(), 50);

try {
  await sleep("1s", { signal: controller.signal });
} catch (error) {
  console.log("Sleep was aborted");
}
```

## API

### `sleep(duration, options?)`

Returns a Promise that resolves after the specified duration.

- `duration` - Either a `Duration` (branded number) or a string like `"100ms"`, `"1s"`, `"5m"`, `"1h"`
- `options.signal` - Optional `AbortSignal` to cancel the sleep

### Duration Constructors

- `ms(n)` - Create duration in milliseconds
- `sec(n)` - Create duration in seconds
- `min(n)` - Create duration in minutes
- `hr(n)` - Create duration in hours

## Scripts

```bash
bun test              # Run tests
bun run check         # Format, lint, type check
bun run test:mutation # Run mutation testing
```

## License

GPL-2.0 - See [LICENSE](LICENSE) for details.
