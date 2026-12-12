#!/usr/bin/env node

import path from "node:path"

import { Command, InvalidArgumentError } from "commander"

import manifest from "../package.json" with { type: "json" }
import {
  createPackage,
  findTemplates,
  orderTemplates,
} from "../src/templates.js"

const SURFACES_DIR = path.join(import.meta.dirname, "..", "surfaces")

// npm's own rule for a package name, with an optional scope
const NPM_NAME = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/
const GITHUB_REPO = /^[\w.-]+\/[\w.-]+$/
// create fills the description into package.json as text, so a quote or a
// backslash would break its JSON
const ONE_LINE = /^[^"\\\p{Cc}]+$/u

/**
 * @param {RegExp} pattern
 * @param {string} shape The shape the value must have, for the error
 * @returns {(value: string) => string}
 */
const parseMatch = (pattern, shape) => value => {
  if (!pattern.test(value)) throw new InvalidArgumentError(`Expected ${shape}.`)
  return value
}

/**
 * @param {string} value
 * @param {string[]} values
 * @returns {string[]}
 */
const collect = (value, values) => [...values, value]

// A reader that closes the pipe early, eg. `list | head -n 1`, wants no more
// lines. Without this, Node throws EPIPE at the next write
process.stdout.on("error", (/** @type {NodeJS.ErrnoException} */ error) => {
  if (error.code === "EPIPE") process.exit(0)
  throw error
})

const program = new Command()

program
  .name("asd14-create")
  .description(manifest.description)
  .version(manifest.version)

program
  .command("list")
  .description("Print each template, eg. node/pkg_library")
  .action(async () => {
    const templates = await findTemplates(SURFACES_DIR)
    process.stdout.write(`${templates.join("\n")}\n`)
  })

const createCommand = program
  .command("create", { isDefault: true })
  .description("Create a package from templates, in an empty folder")
  .argument("<dir>", "The folder to create the package in. It may contain .git")
  .requiredOption(
    "--name <name>",
    "The npm name of the package, eg. @asd14/foo",
    parseMatch(NPM_NAME, "an npm package name, eg. @asd14/foo")
  )
  .requiredOption(
    "--description <text>",
    'One line, without " or \\, that says what the package does',
    parseMatch(ONE_LINE, 'one line, without " or \\')
  )
  .requiredOption(
    "--repo <owner/name>",
    "The GitHub repo of the package, eg. asd-xiv/foo",
    parseMatch(GITHUB_REPO, "a GitHub repo, eg. asd-xiv/foo")
  )
  .option(
    "-p, --package <template>",
    "The package template. create applies the pkg_base of its surface first",
    "node/pkg_library"
  )
  .option(
    "-u, --unit <template>",
    "A unit template to apply over the package, eg. github/unit_npm-workflows. Repeatable, applied in the given order",
    collect,
    /** @type {string[]} */ ([])
  )
  .action(
    async (
      /** @type {string} */ dir,
      /** @type {{ name: string, description: string, repo: string, package: string, unit: string[] }} */ options
    ) => {
      try {
        const templates = orderTemplates({
          packageTemplate: options.package,
          unitTemplates: options.unit,
          templates: await findTemplates(SURFACES_DIR),
        })
        const files = await createPackage(dir, {
          root: SURFACES_DIR,
          templates,
          values: {
            "package-name": options.name,
            "package-description": options.description,
            "github-repo": options.repo,
            "year": String(new Date().getFullYear()),
          },
        })

        process.stdout.write(
          `Created ${files.length} files in ${dir}, from ${templates.join(", ")}\n`
        )
      } catch (error) {
        program.error(
          `error: ${error instanceof Error ? error.message : String(error)}`
        )
      }
    }
  )

// The command line reads in the order create applies the templates: the
// package, then each unit. Commander sets the value of each -u before this
// listener runs
createCommand.on("option:package", () => {
  if (createCommand.getOptionValueSource("unit") === "cli") {
    createCommand.error("error: put --package before --unit")
  }
})

await program.parseAsync()
