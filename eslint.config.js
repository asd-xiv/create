import path from "node:path"
import {
  devConfig,
  getIgnorePatterns,
  nodeConfig,
} from "@asd14/eslint-config/node"

const SRC_FILES = ["bin/**/*.js", "src/**/*.js"]
const TEST_FILES = ["src/**/*.test.js"]
const DEV_FILES = ["eslint.config.js"]

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    ignores: [
      ...getIgnorePatterns(path.join(import.meta.dirname, ".gitignore")),
      // Each package that create writes lints its files with its own config
      "surfaces/",
    ],
  },
  {
    files: SRC_FILES,
    ...nodeConfig,
  },
  {
    files: [...TEST_FILES, ...DEV_FILES],
    ...nodeConfig,
    ...devConfig,
    rules: {
      ...nodeConfig.rules,
      ...devConfig.rules,
    },
  },
]
