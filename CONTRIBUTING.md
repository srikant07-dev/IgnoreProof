# Contributing

Product code and tests are written in Blood 0.0.28. Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

1. Add a test that fails without your change.
2. Run `blood check` and `blood test pkg apps --release`.
3. If you changed how rules match, run the comparisons in [docs/TESTING.md](docs/TESTING.md).

Keep file access in `apps/cli` and `pkg/fixes`. The other packages must also work in the browser.

Report what you measured, including failures. Sampled results are not proofs.
