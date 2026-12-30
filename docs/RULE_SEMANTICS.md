# Rule semantics

What IgnoreProof models, based on [Git](https://git-scm.com/docs/gitignore), [Docker](https://docs.docker.com/build/concepts/context/) and [npm-packlist](https://github.com/npm/npm-packlist).

## Git

* Rules apply relative to the folder of their `.gitignore`. Deeper files take priority.
* The last matching rule wins.
* A file cannot be re-included if one of its parent folders is excluded.
* A name without a slash matches at any depth.
* `.git/info/exclude` is read. The user-wide ignore file is not.

## Docker

* Patterns are matched from the root of the build context. Use `**/name` to match at any depth.
* The last matching rule wins, and an exception can bring back a file inside an excluded folder.
* `<Dockerfile name>.dockerignore` replaces `.dockerignore` when it exists.
* Character classes are negated with `[^a]`, not `[!a]`.
* On Linux and macOS, a backslash before a letter or digit is a regular expression escape. For example, `\d` matches any digit. IgnoreProof reports these as IP005.
* A class containing `*` or `?`, and the escapes `\x`, `\p`, `\Q` and octal, are reported as malformed and not modelled.

* Docker only notices some malformed rules when a file reaches them, so it may accept a file that IgnoreProof reports as IP005.

## npm

* `files` in `package.json` limits what is packed. `.npmignore` is used in place of `.gitignore` in the same folder.
* `package.json`, README and license files at the root are always packed. `node_modules`, `.git` and lock files at the root never are.
* An ignore file in a subfolder is applied after the root rules, so it can drop the file named in `main` or `bin`.
* Workspaces and bundled dependencies are not modelled.
