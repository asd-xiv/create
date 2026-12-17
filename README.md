# @asd14/create

> Scaffold packages from composable templates.

**🧱 Composable templates**\
`create` applies a base template, one package template, then each unit template
in the order you give

## Table of contents

<!-- vim-markdown-toc GFM -->

- [Quick start](#quick-start)
- [Vocabulary](#vocabulary)
- [Compose](#compose)
- [Registry](#registry)
- [Placeholders](#placeholders)
- [Develop](#develop)

<!-- vim-markdown-toc -->

## Quick start

```sh
npm create @asd14 -- \
  --name @asd14/foo --description "Do one thing" --repo asd-xiv/foo \
  -p node/pkg_library -u github/unit_npm-workflows \
  foo
# => Created 24 files in foo, from node/pkg_base, node/pkg_library, github/unit_npm-workflows
```

- Pass the flags after `--`. npm reads each flag before it as its own
- `create` writes only into an empty folder, or one with only `.git`

```sh
npx @asd14/create list
# => github/unit_npm-workflows
# => node/pkg_base
# => node/pkg_blocks-api
# => …
```

## Vocabulary

| Term             | Meaning                                                               |
| ---------------- | --------------------------------------------------------------------- |
| Surface          | First folder under `surfaces/`, such as `node`, `react`, or `github`. |
| Package template | `pkg_*`: package skeleton.                                            |
| Unit template    | `unit_*`: additive template for one concern.                          |
| Base template    | `pkg_base`: applied before each package template of its surface.      |
| Composition      | Ordered overlay of templates for one package.                         |

## Compose

`create` applies the templates in this order:

| Step | Template                     | Flag                                                 |
| ---- | ---------------------------- | ---------------------------------------------------- |
| 1    | `<surface>/pkg_base`         | None. When the surface of `--package` has one        |
| 2    | `<surface>/pkg_<kind>`       | `-p, --package`, default `node/pkg_library`          |
| 3    | `<any-surface>/unit_<topic>` | `-u, --unit`, repeatable, applied in the given order |

```sh
npm create @asd14 -- -p node/pkg_library -u github/unit_npm-workflows …
# applies node/pkg_base → node/pkg_library → github/unit_npm-workflows
```

- Put `--package` before each `--unit`, so the command reads in the order
  `create` applies the templates
- A later template replaces a file of an earlier one, whole: `create` merges
  nothing. So give each template files no other template of the package has, eg.
  only a package template has `package.json`
- Only a package template has `package.json`, so it declares what the other
  templates of the package run:

  | Template                    | Scripts                                                              | devDependencies                                                                  |
  | :-------------------------- | :------------------------------------------------------------------- | :------------------------------------------------------------------------------- |
  | `node/pkg_base`             | `prepare`, which sets `core.hooksPath`, `lint`, `typecheck`          | `@asd14/prettier-config`, `@asd14/release-config`, `@commitlint/cli`, `prettier` |
  | `github/unit_npm-workflows` | `build`, into `dist/`, `lint`, `typecheck`, `unit-test`, `type-test` | `@asd14/release-config`, `@commitlint/cli`, `semantic-release`                   |

## Registry

| Template                           | Role                                                                   |
| ---------------------------------- | ---------------------------------------------------------------------- |
| `github/unit_npm-workflows`        | npm CI and release workflows                                           |
| `node/pkg_base`                    | Git hooks, editor, commitlint and Prettier configs, license and README |
| `node/pkg_blocks-api`              | Blocks API package                                                     |
| `node/pkg_cli`                     | Node.js CLI package                                                    |
| `node/pkg_library`                 | TypeScript library, built with tsc                                     |
| `node/pkg_react`                   | React library                                                          |
| `node/pkg_vblocks-app`             | VBlocks app                                                            |
| `node/unit_blocks-route`           | Blocks route unit                                                      |
| `node/unit_factory`                | Factory function unit                                                  |
| `node/unit_knex`                   | Knex unit                                                              |
| `node/unit_singleton`              | Singleton unit                                                         |
| `react/unit_container-component`   | Container component unit                                               |
| `react/unit_context-provider-hook` | Context provider hook unit                                             |
| `react/unit_hook`                  | React hook unit                                                        |
| `react/unit_ui-component`          | UI component unit                                                      |

## Placeholders

`create` fills each placeholder in each file of a template.

| Placeholder               | Flag            | Value                                                         |
| ------------------------- | --------------- | ------------------------------------------------------------- |
| `{{package-name}}`        | `--name`        | The npm name, eg. `@asd14/foo`                                |
| `{{package-description}}` | `--description` | One line, without `"` or `\`, that says what the package does |
| `{{github-repo}}`         | `--repo`        | The GitHub repo, eg. `asd-xiv/foo`                            |
| `{{year}}`                | -               | The current year                                              |

A template contains its `.gitignore` as `gitignore`, because npm never ships a
file named `.gitignore`. `create` renames it.

## Develop

```sh
npm run lint
npm run typecheck
npm run unit-test
```
