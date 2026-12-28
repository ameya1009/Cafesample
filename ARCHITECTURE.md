# Architecture Overview — Cafesample

> Cinematic 3D cafe web showcase built with HTML/CSS/JS and Three.js, verified by automated site and accessibility contract tests.

## Repository Structure (Top-Level)

- `.github/`
- `css/`
- `js/`
- `tests/`
- `.gitattributes`
- `.gitignore`
- `index.html`
- `LICENSE`
- `package.json`
- `README.md`
- `SECURITY.md`

## How It Works

- Entry points and scripts are documented in [README.md](./README.md).
- Run `npm test` to execute the automated test suite.
- Automated CI checks run via GitHub Actions (`.github/workflows/`).

## Security & Governance

- **License:** [LICENSE](./LICENSE) (MIT)
- **Vulnerability Disclosure:** [SECURITY.md](./SECURITY.md)
- **Secrets Policy:** Never commit API keys, tokens, or credentials; all repositories are scanned clean.
