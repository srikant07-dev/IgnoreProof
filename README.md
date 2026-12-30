<p align="center">
  <img src="docs/images/banner.svg" alt="IgnoreProof. Your ignore rules are bleeding files. Find the leaks before those files exist." width="100%">
</p>

<p align="center">
  <a href="https://github.com/anomalyco/blood"><img src="https://img.shields.io/badge/written_in-Blood-e11d3f?style=for-the-badge&labelColor=140b10" alt="Written in Blood"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e11d3f?style=for-the-badge&labelColor=140b10" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/status-pre--release-e11d3f?style=for-the-badge&labelColor=140b10" alt="Status: pre-release">
</p>

<p align="center">
  <a href="#the-idea">The idea</a> ·
  <a href="#see-it-work">See it work</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#build">Build</a> ·
  <a href="#limits">Limits</a>
</p>

## The idea

You add `backup/` to `.gitignore`. You copy the same line into `.dockerignore`. Both files look right, and one of them is leaking.

<p align="center">
  <img src="docs/images/leak.svg" alt="With the rule backup/, Git ignores services/api/backup/customers.sql but Docker lets it into the build." width="100%">
</p>

Git matches that rule at any depth. Docker only matches it in the top folder. So a customer database stays out of Git and still goes into your Docker build.

Most tools look for secrets that are already there. **IgnoreProof looks at the rules.** It makes up the file names your rules are meant to stop, then shows which ones would get through. You can close the gap before the real file exists.

* 🩸 **Finds leaks early.** It checks file names that could appear later, not only today's files.
* 🔍 **Names the rule.** Every finding shows the file and line behind it.
* 🩹 **Patches the wound.** It suggests a fix, previews it, and backs up your file before changing it.
* 🔒 **Stays on your machine.** It works offline, sends no data, and never runs your project's code.

> [!NOTE]
> This is a pre-release. The full test suite has only been run on Windows, and there are no downloads yet, so you need to [build it](#build).

## See it work

The [`examples/leaky`](examples/leaky) project hides `.env` files and backups from Git, but not from Docker:

```text
$ ignoreproof scan --dir examples/leaky

high IP001  .env
  Git ignores this path through .env*, but no Docker rule excludes it. 26 sampled paths affected.
  Rule: .gitignore:1
  Suggested Docker rule: **/.env*  then  !**/.env.example

high IP001  backup/example.txt
  Git ignores this path through backup/, but no Docker rule excludes it. 6 sampled paths affected.
  Rule: .gitignore:3
  Suggested Docker rule: **/backup
```

This output is shortened. None of these files exist, and IgnoreProof never creates them.

### Or use it in your browser

Paste two ignore files into the [playground](#browser-playground) and watch the leaks appear as you type. The same engine runs there as WebAssembly, so your rules never leave the page.

<p align="center">
  <img src="docs/images/playground.png" alt="The playground, with Git and Docker rules on the left and the leaks it found on the right." width="900">
</p>

## Why Blood?

IgnoreProof is written in [Blood](https://github.com/anomalyco/blood), a young programming language. One codebase builds both the command-line app and the browser version. And a tool that hunts for leaks could hardly be written in anything else.

## Does it get the rules right?

It is compared with the real thing: Git itself, Docker's own matching library, and npm. In the latest full run:

| Compared with | Decisions checked | Mismatches |
|---|---:|---:|
| Git | 151,560 | 0 |
| Docker's matcher | 147,960 | 0 |
| npm | 12,809 | 0 |

These are samples, not a proof. See [how it is tested](docs/TESTING.md), including what has not been tested yet.

## Commands

| Command | What it does |
|---|---|
| `ignoreproof scan` | Find gaps in the current project (default) |
| `ignoreproof explain PATH` | Show which rule decides what happens to one file |
| `ignoreproof what-if --docker RULE` | Show what a new Docker rule would change |
| `ignoreproof fix --preview` | Show suggested changes to `.dockerignore` |
| `ignoreproof fix --apply` | Write them, after backing up an existing file |
| `ignoreproof prove` | Compare Git and Docker exactly, for [simple rules](docs/PROOF_ENGINE.md) |
| `ignoreproof report --format html --output report.html` | Save a report as `html`, `json` or `sarif` |
| `ignoreproof init` | Create an optional `ignoreproof.json` |

Run `ignoreproof help` for every option.

### Exit codes

| Code | Meaning |
|---:|---|
| 0 | No findings at or above the chosen level |
| 1 | Findings at or above the chosen level, or `prove` found a difference |
| 2 | Error |
| 3 | `prove` could not decide |

The level is `high` by default. Change it with `--fail-on medium`, or in `ignoreproof.json`:

```json
{ "failOn": "medium" }
```

### Findings

| ID | Meaning |
|---|---|
| IP001 | A file Git ignores can enter the Docker build |
| IP002 | Duplicate rule |
| IP003 | An exception has no effect |
| IP004 | Other rules make this one unnecessary |
| IP005 | Malformed or misleading pattern |
| IP006 | Two rules differ only by letter case |
| IP007 | A Dockerfile has no ignore file |
| IP008 | A file Git ignores would be published by npm |

## Build

You need [Blood](https://github.com/anomalyco/blood) 0.0.28 and Clang 16 or newer. From the repository root:

```sh
blood build cli.main --release -o ignoreproof
```

On Windows, use `-o ignoreproof.exe`.

### Browser playground

Paste two ignore files and compare them. Nothing leaves your browser. This build also needs LLVM's `wasm-ld`.

```sh
blood build playground --target wasm32-unknown-unknown --emit cdylib --release -o apps/playground/ignoreproof.wasm
python -m http.server 8000 --bind 127.0.0.1 --directory apps/playground
```

Then open <http://localhost:8000>.

## Limits

* `scan` checks examples. A clean scan is not a guarantee.
* Ignore rules only affect untracked files. A file you already committed stays in Git.
* A file in the Docker build context does not always end up in the final image.
* Your user-wide Git ignore file is not read, and matching is case-sensitive.
* Docker rules follow Docker on Linux. On Windows, Docker turns `\` into `/` first.
* npm workspaces and bundled dependencies are not supported.

## Project layout

```text
apps/cli/         command-line app
apps/playground/  browser app
pkg/              rule engines, analysis, fixes and reports
tests/            comparisons with Git, Docker's matcher and npm
examples/         a small project with leaks to try
docs/             how it works
tools/            setup and verification scripts
```

Read more: [Architecture](docs/ARCHITECTURE.md), [Rule semantics](docs/RULE_SEMANTICS.md), [Proof mode](docs/PROOF_ENGINE.md), [Testing](docs/TESTING.md).

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Released under the [MIT License](LICENSE).
