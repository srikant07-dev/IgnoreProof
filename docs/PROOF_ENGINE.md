# Proof mode

`ignoreproof scan` tests examples. `ignoreproof prove` checks every possible path, but only for rules it fully supports.

It turns the Git and Docker rules into a state machine and searches for the shortest path on which they disagree. Any path it finds is checked again with the normal rule engines.

| Result | Meaning | Exit code |
|---|---|---:|
| `PROVEN_EQUIVALENT` | Every reachable state was checked and none differs | 0 |
| `COUNTEREXAMPLE` | The path shown is treated differently | 1 |
| `INCONCLUSIVE` | A rule is unsupported, or a limit was reached | 3 |

## What is supported

* Rules in the root `.gitignore` and the Docker ignore file.
* Plain text, `*`, `?`, a leading `**/`, folder rules and exceptions.
* Regular, untracked files, with case-sensitive names made of ASCII letters, digits, spaces and `. _ - + @`.

Nested ignore files, character classes, escapes, any other `**` and npm are not supported.

"Equivalent" means Git and Docker ignore exactly the same files. Many good setups are not equivalent, because a Docker build often leaves out files that Git tracks.
