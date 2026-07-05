# @asd14/templates

> Scaffold packages from composable templates.

> [!NOTE]  
> This README doubles as `AGENTS.md`.

## Table of contents

<!-- vim-markdown-toc GFM -->

- [Install](#install)
- [Vocabulary](#vocabulary)
- [Compose](#compose)
- [Order](#order)
- [Registry](#registry)
- [Placeholders](#placeholders)
- [Develop](#develop)

<!-- vim-markdown-toc -->

## Install

```bash
npm install --save-dev @asd14/templates
```

Templates live under `node_modules/@asd14/templates/surfaces/`.

## Vocabulary

| Term             | Meaning                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| Surface          | First folder under `surfaces/`, such as `node`, `react`, or `github`.   |
| Package          | Output built from one package template and zero or more unit templates. |
| Package template | `pkg_*`: package skeleton.                                              |
| Unit template    | `unit_*`: additive template for one concern.                            |
| Base template    | `*_base`: template applied before variants.                             |
| Composition      | Ordered overlay of templates for one package.                           |

## Compose

Choose and apply templates in order:

> [!NOTE]  
> AI Agents: ask for these values before choosing paths. Do not infer them from
> folder names.

```text
surfaces/<surface>/pkg_base
-> surfaces/<surface>/pkg_<kind>
-> surfaces/<surface>/unit_base
-> surfaces/<surface>/unit_<pattern>
-> surfaces/<other-surface>/unit_<pattern>
```

Example:

```text
surfaces/node/pkg_base
-> surfaces/node/pkg_cli
-> surfaces/github/unit_npm-workflows
```

## Order

| Step | Path                                 | Rule                          |
| ---- | ------------------------------------ | ----------------------------- |
| 1    | `surfaces/<surface>/pkg_base/`       | Start here.                   |
| 2    | `surfaces/<surface>/pkg_<kind>/`     | Use one package kind.         |
| 3    | `surfaces/<surface>/unit_base/`      | Add when the surface has one. |
| 4    | `surfaces/<surface>/unit_<pattern>/` | Add zero or more units.       |

> [!NOTE] Agents: add a unit only after the user names what it adds.

## Registry

| Path                                        | Role                         |
| ------------------------------------------- | ---------------------------- |
| `surfaces/github/unit_base`                 | GitHub base unit             |
| `surfaces/github/unit_npm-workflows`        | Reusable npm CI workflows    |
| `surfaces/node/pkg_base`                    | Base Node.js library package |
| `surfaces/node/pkg_blocks-api`              | Blocks API package           |
| `surfaces/node/pkg_cli`                     | Node.js CLI package          |
| `surfaces/node/pkg_pi-extension`            | SH41 Pi extension package    |
| `surfaces/node/unit_blocks-route`           | Blocks route unit            |
| `surfaces/node/unit_factory`                | Factory function unit        |
| `surfaces/node/unit_knex`                   | Knex unit                    |
| `surfaces/node/unit_singleton`              | Singleton unit               |
| `surfaces/react/pkg_base`                   | Base React package           |
| `surfaces/react/pkg_vblocks-app`            | VBlocks app package          |
| `surfaces/react/unit_container-component`   | Container component unit     |
| `surfaces/react/unit_context-provider-hook` | Context provider hook unit   |
| `surfaces/react/unit_hook`                  | React hook unit              |
| `surfaces/react/unit_ui-component`          | UI component unit            |

## Placeholders

| Placeholder               | Meaning                       |
| ------------------------- | ----------------------------- |
| `{{package-name}}`        | Package name without scope.   |
| `{{package-description}}` | One-line package description. |

> [!NOTE]  
> AI Agents: ask for each value before copying templates.

## Develop

```bash
npx nx lint @asd14/templates
```
