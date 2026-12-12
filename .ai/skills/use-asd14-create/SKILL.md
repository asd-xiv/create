---
name: use-asd14-create
description: |
  Creates a Node.js package from composable templates with @asd14/create, eg.
  a TypeScript library with its git hooks, lint and CI workflows. Use when the
  User wants a new package, or the project's package.json has @asd14/create.
metadata:
  version: "0.1.0"
---

`@asd14/create` creates a package from composable templates, like
`npm create vite`. It does not run git, create the GitHub repo or set up the npm
publish of the release workflow. It never updates a package it created. When two
templates contain the same file, the later template's file replaces the earlier
one.

## Features

<!-- sh41: copied from the features at the top of README.md. Update both
together -->

- A package from `node/pkg_library` and `github/unit_npm-workflows` passes
  `lint`, `typecheck`, `build` and `unit-test` after `npm install`
- `create` applies a base template, one package template, then each unit
  template in the order you give
- `create` stops before it writes a file when the target folder contains
  anything but `.git`, or a placeholder has no value

## TL;DR

- List the templates, one `<surface>/<template>` per line:\
  `npx @asd14/create list`
- Create a TypeScript library in a new folder, the last argument:\
  `npm create @asd14 -- --name @acme/todo --description "Track todos" --repo acme/todo -p node/pkg_library -u github/unit_npm-workflows todo`
- Create the package in the current folder, eg. a repo you just cloned, which
  contains only `.git`:\
  `npm create @asd14 -- --name @acme/todo --description "Track todos" --repo acme/todo -p node/pkg_library -u github/unit_npm-workflows .`
- Pass the flags after `--`. npm reads each flag before it as its own:\
  `npm create @asd14 -- …`
- Give one package template, then each unit template with its own `-u`, in the
  order `create` applies them:\
  `-p node/pkg_library -u github/unit_npm-workflows`
- Install, then run the checks CI runs:\
  `npm install && npm run lint && npm run typecheck && npm run build && npm run unit-test`

## Conventions

- Ask the User for the package template, each unit template, the npm name, eg.
  `@acme/todo`, a one-line description, and the GitHub repo as `owner/name`, eg.
  `acme/todo`, before you run `create`. Do not infer them from folder names
  - `list` prints the templates, and the Registry of `README.md` says what each
    one is for

## Index

If you are unsure about a topic, read the docs below that cover it, instead of
answering on a guess.

Paths are relative to the package root: the create repo, or
`node_modules/@asd14/create/` in a project that installs it.

- `README.md`
