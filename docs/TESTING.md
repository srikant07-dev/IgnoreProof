# Testing

## Quick checks

```sh
blood check
blood test pkg apps --release
```

Some tests write files in memory or explore thousands of cases, so they need Clang and native code.

## Comparisons with the real tools

`tools/verify.sh` builds everything and compares the rule engines with:

* Git, using `git check-ignore`
* Docker, using Moby's [patternmatcher](https://github.com/moby/patternmatcher) library
* npm, using `npm pack --dry-run --ignore-scripts`

It also applies and undoes fixes on real files, and checks that the browser and command-line versions agree.

You need Blood, Clang with `wasm-ld`, Go, Node.js, npm and Git. On Windows, run it in Git Bash.

1. Download the sample `.gitignore` files with PowerShell 7: `pwsh tests/fixtures/fetch.ps1`
2. Run `bash tools/verify.sh .tmp/verify .tmp/real-ignores 1`

The first folder must not exist yet. The last number is the seed. Use a new one to test new cases. A full run takes about three minutes on an 18-thread PC.

## Latest results

Measured on 30 December 2026 with Windows 11, Blood 0.0.28, Git 2.56.1, npm-packlist 10.0.4 and patternmatcher 0.6.1, using seed 701.

| Check | Count | Mismatches |
|---|---:|---:|
| Git decisions | 151,560 | 0 |
| Docker decisions | 147,960 | 0 |
| npm decisions | 12,809 | 0 |
| Fix, undo and concurrent-edit scenarios | 225 | 0 |
| Projects where the browser and command line agree | 75 | 0 |

These are samples, not a proof.

On Linux (Ubuntu 24.04), every push runs the 46 unit tests, builds the command-line app, and scans and fixes the example project. This passes. The comparisons above have only been run on Windows.

## Not tested yet

* The comparisons with Git, Docker and npm on Linux
* macOS
* A real `docker build`
* Symlinks, unreadable folders and a fix that is interrupted
* The playground on a real phone
