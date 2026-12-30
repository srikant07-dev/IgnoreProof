# Security

IgnoreProof makes no network requests and runs no project code. It reads ignore files and `package.json`, and checks whether a Dockerfile exists. Only `fix --apply`, `init` and `--output` write files.

A clean scan does not guarantee that no secret is shipped. Keep secrets out of the project folder where you can.

## Reporting a vulnerability

If this repository's **Security** tab offers **Report a vulnerability**, use that. Otherwise, open an issue asking for a private contact, and leave out the details.
