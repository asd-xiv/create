Before submitting your PR:

- Name the PR using [conventional commits](https://www.conventionalcommits.org)
  (enforced by CI). The scope is the surface, eg. `feat(node): …`
- Check for an existing template that might cover the same case

---

## Primary

1. Add the package template `pkg_foo` to the `node` surface

## Secondary

1. Fix a script of an existing template

## Checklist

- [ ] Scaffold a package from each template you changed, and run its build,
      lint, typecheck and tests
- [ ] Tests for a change to `src/`
- [ ] Update `README.md` when a fact it shows changes, eg. the file count of the
      Quick Start
