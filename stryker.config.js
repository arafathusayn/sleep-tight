// @ts-check
import os from "node:os";

const cpuCount = os.cpus().length;

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  mutate: ["src/**/*.ts", "!src/**/*.test.ts"],
  testRunner: "command",
  commandRunner: {
    command: "bun test --bail",
  },
  checkers: ["typescript"],
  tsconfigFile: "tsconfig.json",
  reporters: ["clear-text", "progress"],
  concurrency: cpuCount,
  timeoutMS: 1000,
  coverageAnalysis: "all",
};

export default config;
