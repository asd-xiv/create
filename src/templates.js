import {
  chmod,
  glob,
  mkdir,
  readdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises"
import path from "node:path"

/** @typedef {{ source: string, target: string }} TemplateFile */

// npm never ships a file named .gitignore, so a template contains it as
// gitignore
const RENAMES = new Map([["gitignore", ".gitignore"]])

const PLACEHOLDER = /\{\{([a-z-]+)\}\}/g

/**
 * Find the templates in a folder of surfaces, as `<surface>/<template>`, eg.
 * `node/pkg_base`.
 *
 * @param {string} root The folder that contains one folder per surface
 * @returns {Promise<string[]>} The templates, sorted
 *
 * @example
 * await findTemplates("surfaces")
 * // => ["github/unit_npm-workflows", "node/pkg_base", "node/pkg_cli", …]
 */
const findTemplates = async root => {
  const templates = []
  // The trailing slash matches folders only
  for await (const template of glob("*/*/", { cwd: root })) {
    templates.push(template)
  }

  return templates.sort()
}

/**
 * Order the templates of one package: the `pkg_base` of its surface when the
 * surface has one, the package template, then each unit template in the given
 * order.
 *
 * @param {object} options
 * @param {string} options.packageTemplate A `pkg_*` template other than
 *   `pkg_base`, eg. `node/pkg_cli`
 * @param {string[]} options.unitTemplates `unit_*` templates, of any surface
 * @param {string[]} options.templates The templates that exist
 * @returns {string[]} The templates, in the order to apply them
 * @throws {Error} When a template does not exist or is of the wrong kind, or
 *   the package template is a `pkg_base`
 *
 * @example
 * orderTemplates({
 *   packageTemplate: "node/pkg_cli",
 *   unitTemplates: ["github/unit_npm-workflows"],
 *   templates: await findTemplates("surfaces"),
 * })
 * // => ["node/pkg_base", "node/pkg_cli", "github/unit_npm-workflows"]
 */
const orderTemplates = ({ packageTemplate, unitTemplates, templates }) => {
  const guardTemplate = (
    /** @type {string} */ template,
    /** @type {string} */ prefix
  ) => {
    const [, name = ""] = template.split("/")
    if (!templates.includes(template) || !name.startsWith(prefix)) {
      throw new Error(
        `No ${prefix}* template ${template}. Run list to see them`
      )
    }
  }

  guardTemplate(packageTemplate, "pkg_")
  for (const template of unitTemplates) guardTemplate(template, "unit_")

  const [surface] = packageTemplate.split("/")
  const baseTemplate = `${surface}/pkg_base`
  if (packageTemplate === baseTemplate) {
    throw new Error(
      `${baseTemplate} applies before each package of its surface. Pick a package template`
    )
  }

  return [
    ...(templates.includes(baseTemplate) ? [baseTemplate] : []),
    packageTemplate,
    ...unitTemplates,
  ]
}

/**
 * Fill each `{{key}}` of a text with its value.
 *
 * @param {string} text
 * @param {Record<string, string>} values
 * @param {string} file The file of the text, for the error
 * @returns {string}
 * @throws {Error} When the text names a key without a value
 *
 * @example
 * fillPlaceholders("# {{package-name}}", { "package-name": "@asd14/foo" }, "README.md")
 * // => "# @asd14/foo"
 */
const fillPlaceholders = (text, values, file) =>
  text.replaceAll(PLACEHOLDER, (_match, /** @type {string} */ key) => {
    const value = values[key]
    if (value === undefined) {
      throw new Error(`${file} names {{${key}}}, which has no value`)
    }

    return value
  })

/**
 * List the files of a template, each with the path it gets in a package.
 *
 * @param {string} templateDir
 * @returns {Promise<TemplateFile[]>}
 */
const listTemplateFiles = async templateDir => {
  const files = []
  for (const entry of await readdir(templateDir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue

    const source = path.join(entry.parentPath, entry.name)
    const relativePath = path.relative(templateDir, source)
    // An empty template contains only a .gitkeep, which the package lacks
    if (relativePath === ".gitkeep") continue

    files.push({
      source,
      target: path.join(
        path.dirname(relativePath),
        RENAMES.get(entry.name) ?? entry.name
      ),
    })
  }

  return files
}

/**
 * Create a package from templates, in an empty folder. A later template
 * replaces a file of an earlier one, and the package gets each file with its
 * placeholders filled.
 *
 * - A file named `gitignore` becomes `.gitignore`
 * - Each file keeps the mode of its template file, so a git hook stays
 *   executable
 * - A `.gitkeep` at the root of a template, which keeps an empty template in
 *   git, stays out of the package
 *
 * @param {string} dir The folder to create the package in. It may contain .git
 * @param {object} options
 * @param {string} options.root The folder that contains one folder per surface
 * @param {string[]} options.templates The templates, in the order to apply them
 * @param {Record<string, string>} options.values The value of each placeholder
 * @returns {Promise<string[]>} The files it created, relative to dir, sorted
 * @throws {Error} Before it writes a file, when dir contains files other than
 *   .git, or a file names a placeholder without a value
 *
 * @example
 * await createPackage("foo", {
 *   root: "surfaces",
 *   templates: ["node/pkg_base", "node/pkg_library"],
 *   values: { "package-name": "@asd14/foo", … },
 * })
 * // => [".commitlintrc", ".editorconfig", …, "tsconfig.json"]
 */
const createPackage = async (dir, { root, templates, values }) => {
  const entries = await readdir(dir).catch(
    (/** @type {NodeJS.ErrnoException} */ error) => {
      if (error.code === "ENOENT") return []
      throw error
    }
  )
  if (entries.some(name => name !== ".git")) {
    throw new Error(
      `${dir} contains files. create writes only into an empty folder, or one with only .git`
    )
  }

  const templateFiles = await Promise.all(
    templates.map(template => listTemplateFiles(path.join(root, template)))
  )
  // A later template's file replaces an earlier one with the same target
  const files = [
    ...new Map(templateFiles.flat().map(file => [file.target, file])).values(),
  ]

  const filledFiles = await Promise.all(
    files.map(async ({ source, target }) => ({
      target,
      text: fillPlaceholders(await readFile(source, "utf8"), values, target),
      mode: (await stat(source)).mode,
    }))
  )

  for (const { target, text, mode } of filledFiles) {
    const file = path.join(dir, target)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, text)
    // Keep a hook executable, eg. .githook/commit-msg
    await chmod(file, mode)
  }

  return files.map(file => file.target).sort()
}

export { createPackage, fillPlaceholders, findTemplates, orderTemplates }
