import { deepStrictEqual, ok, rejects, strictEqual, throws } from "node:assert"
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, describe, test } from "node:test"

import {
  createPackage,
  fillPlaceholders,
  findTemplates,
  orderTemplates,
} from "./templates.js"

const SURFACES_DIR = path.join(import.meta.dirname, "..", "surfaces")
const VALUES = {
  "package-name": "@asd14/foo",
  "package-description": "Do one thing",
  "github-repo": "asd-xiv/foo",
  "year": "2026",
}
const TEMPLATES = [
  "github/unit_npm-workflows",
  "node/pkg_base",
  "node/pkg_cli",
  "node/unit_factory",
  "node/unit_knex",
]

/** @type {string[]} */
const temporaryDirectories = []
after(() =>
  Promise.all(
    temporaryDirectories.map(dir => rm(dir, { recursive: true, force: true }))
  )
)

const createTemporaryDir = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "templates-"))
  temporaryDirectories.push(dir)
  return dir
}

/**
 * @param {Record<string, string>} files The text of each file, by its path
 * @returns {Promise<string>} The folder that contains the files
 */
const createFiles = async files => {
  const dir = await createTemporaryDir()
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true })
    await writeFile(path.join(dir, file), text)
  }
  return dir
}

/**
 * @param {string} dir
 * @returns {Promise<string[]>} The files in dir, relative to it, sorted
 */
const listFiles = async dir =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile())
    .map(entry => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort()

describe("templates :: findTemplates :: valid", () => {
  test("given [two surfaces] should [list each template as <surface>/<template>, sorted]", async () => {
    // readdir lists each folder sorted, so only a sort of the whole list puts
    // react-native/ before react/: "-" sorts before "/"
    const root = await createFiles({
      "react/pkg_a/README.md": "",
      "react-native/pkg_b/README.md": "",
    })

    deepStrictEqual(await findTemplates(root), [
      "react-native/pkg_b",
      "react/pkg_a",
    ])
  })
})

describe("templates :: findTemplates :: edge", () => {
  test("given [a file beside the surfaces and the templates] should [skip it]", async () => {
    const root = await createFiles({
      "README.md": "",
      "node/.gitignore": "",
      "node/pkg_a/README.md": "",
    })

    deepStrictEqual(await findTemplates(root), ["node/pkg_a"])
  })
})

describe("templates :: orderTemplates :: valid", () => {
  test("given [a package template and units] should [order the pkg_base of its surface, the package template, then each unit as given]", () => {
    deepStrictEqual(
      orderTemplates({
        packageTemplate: "node/pkg_cli",
        unitTemplates: [
          "node/unit_factory",
          "github/unit_npm-workflows",
          "node/unit_knex",
        ],
        templates: TEMPLATES,
      }),
      [
        "node/pkg_base",
        "node/pkg_cli",
        "node/unit_factory",
        "github/unit_npm-workflows",
        "node/unit_knex",
      ]
    )
  })
})

describe("templates :: orderTemplates :: edge", () => {
  test("given [a surface without pkg_base] should [start with the package template]", () => {
    deepStrictEqual(
      orderTemplates({
        packageTemplate: "web/pkg_site",
        unitTemplates: ["node/unit_factory"],
        templates: [...TEMPLATES, "web/pkg_site"],
      }),
      ["web/pkg_site", "node/unit_factory"]
    )
  })
})

describe("templates :: orderTemplates :: invalid", () => {
  test("given [a unit template as the package template] should [throw]", () => {
    throws(
      () =>
        orderTemplates({
          packageTemplate: "node/unit_factory",
          unitTemplates: [],
          templates: TEMPLATES,
        }),
      /No pkg_\* template node\/unit_factory/
    )
  })

  test("given [pkg_base as the package template] should [throw]", () => {
    throws(
      () =>
        orderTemplates({
          packageTemplate: "node/pkg_base",
          unitTemplates: [],
          templates: TEMPLATES,
        }),
      /node\/pkg_base applies before each package of its surface/
    )
  })

  test("given [a unit template that does not exist] should [throw]", () => {
    throws(
      () =>
        orderTemplates({
          packageTemplate: "node/pkg_cli",
          unitTemplates: ["github/unit_nope"],
          templates: TEMPLATES,
        }),
      /No unit_\* template github\/unit_nope/
    )
  })
})

describe("templates :: fillPlaceholders :: valid", () => {
  test("given [a text with two keys] should [fill each with its value]", () => {
    strictEqual(
      fillPlaceholders("{{year}} {{package-name}}", VALUES, "LICENSE"),
      "2026 @asd14/foo"
    )
  })
})

describe("templates :: fillPlaceholders :: invalid", () => {
  test("given [a key without a value] should [throw, naming the file and the key]", () => {
    throws(
      () => fillPlaceholders("{{nope}}", VALUES, "LICENSE"),
      /LICENSE names \{\{nope\}\}, which has no value/
    )
  })
})

describe("templates :: createPackage :: valid", () => {
  test("given [a new folder, and pkg_base, pkg_library and the npm workflows] should [write and return each file, filled, renamed and with its mode]", async () => {
    const dir = path.join(await createTemporaryDir(), "foo")

    const files = await createPackage(dir, {
      root: SURFACES_DIR,
      templates: [
        "node/pkg_base",
        "node/pkg_library",
        "github/unit_npm-workflows",
      ],
      values: VALUES,
    })

    deepStrictEqual(await listFiles(dir), files)
    ok(files.includes(".gitignore"))
    ok(!files.includes("gitignore"))
    ok(files.includes(path.join(".github", "workflows", "main.yml")))

    const manifest = JSON.parse(
      await readFile(path.join(dir, "package.json"), "utf8")
    )
    strictEqual(manifest.name, "@asd14/foo")

    for (const file of files) {
      const text = await readFile(path.join(dir, file), "utf8")
      ok(!/\{\{[a-z-]+\}\}/.test(text), `${file} keeps a placeholder`)
    }

    // git runs a hook only when it is executable
    ok((await stat(path.join(dir, ".githook", "commit-msg"))).mode & 0o100)
  })

  test("given [two templates with the same file] should [write the later one's]", async () => {
    const root = await createFiles({
      "a/pkg_one/README.md": "one",
      "a/pkg_two/README.md": "two",
    })
    const dir = await createTemporaryDir()

    await createPackage(dir, {
      root,
      templates: ["a/pkg_one", "a/pkg_two"],
      values: VALUES,
    })

    strictEqual(await readFile(path.join(dir, "README.md"), "utf8"), "two")
  })
})

describe("templates :: createPackage :: edge", () => {
  test("given [a folder with only .git] should [create the package in it]", async () => {
    const root = await createFiles({ "a/pkg_one/README.md": "" })
    const dir = await createTemporaryDir()
    await mkdir(path.join(dir, ".git"))

    await createPackage(dir, {
      root,
      templates: ["a/pkg_one"],
      values: VALUES,
    })

    deepStrictEqual((await readdir(dir)).sort(), [".git", "README.md"])
  })

  test("given [a .gitkeep at the root of a template and one in its folder] should [write only the one in the folder]", async () => {
    const root = await createFiles({
      "a/pkg_one/.gitkeep": "",
      "a/pkg_one/docs/.gitkeep": "",
    })
    const dir = await createTemporaryDir()

    const files = await createPackage(dir, {
      root,
      templates: ["a/pkg_one"],
      values: VALUES,
    })

    deepStrictEqual(files, [path.join("docs", ".gitkeep")])
  })
})

describe("templates :: createPackage :: invalid", () => {
  test("given [a folder that contains a file] should [throw, and write nothing]", async () => {
    const root = await createFiles({ "a/pkg_one/README.md": "" })
    const dir = await createFiles({ "notes.md": "" })

    await rejects(
      createPackage(dir, {
        root,
        templates: ["a/pkg_one"],
        values: VALUES,
      }),
      /contains files/
    )
    deepStrictEqual(await readdir(dir), ["notes.md"])
  })

  test("given [a placeholder without a value] should [throw, and write nothing]", async () => {
    const root = await createFiles({
      "a/pkg_one/LICENSE": "",
      "a/pkg_one/README.md": "# {{nope}}",
    })
    const dir = await createTemporaryDir()

    await rejects(
      createPackage(dir, {
        root,
        templates: ["a/pkg_one"],
        values: VALUES,
      }),
      /\{\{nope\}\}/
    )
    deepStrictEqual(await readdir(dir), [])
  })
})
