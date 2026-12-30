# Architecture

One analysis engine serves both the command line and the browser. Most packages never touch the disk.

| Package | Responsibility |
|---|---|
| `core` | Shared types: rules, decisions, findings and reports |
| `paths` | Checks and joins relative paths |
| `patterns` | Glob matching for Git and Docker |
| `gitignore`, `dockerignore`, `npmignore` | Parse rules and decide what happens to a path |
| `generator` | Makes up example paths from the rules, at most 25,000 |
| `proof` | Exact comparison for a limited set of rules |
| `explain` | Finding titles and severity |
| `analyzer` | Compares decisions and produces a report |
| `fixes` | Proposes, writes and undoes changes to `.dockerignore` |
| `reports` | Text, JSON, SARIF and HTML output |
| `apps/cli` | Reads projects, prints results and sets exit codes |
| `apps/playground` | Exposes the analyzer to the browser as WebAssembly |

`tests/differential`, `tests/differential/npm` and `tests/integration` are also packages. They build test programs and are not part of the product.

## Conventions

* Each package under `pkg` uses its folder name as its namespace.
* Paths are relative, use `/`, and name regular files.
* A decision holds the index of the deciding rule, or -1 if no rule matched. Line numbers start at 1.
* A rule's `base` is the folder of the ignore file it came from, or empty for the root.

## Main entry points

* `gitignore.decide`, `dockerignore.decide` and `npmignore.decide` return one decision with a trace.
* `gitignore.verdict` and `dockerignore.verdict` return the same decision without the trace.
* `analyzer.analyze` runs a full analysis. `analyzer.play` is its browser version.
* `fixes.propose` works in memory. `fixes.apply` and `fixes.restore` write files.
* `proof.check` returns a status, a path and a reason.
