# LinuxFrnds

LinuxFrnds is a retro-styled, automated Bash and Unix command reference. **It is not a discussion forum and does not have user accounts, human contributors, or a forum database.**

GitHub Pages hosts the static frontend. A Cloudflare Worker forwards submitted text to the OpenAI Responses API and returns an automated explanation. Commands are never executed on the visitor's device.

## Features

- Automated Bash/Unix command explanations in Polish, including ordered execution details, examples, assumptions and side-effect warnings.
- Multiple-choice question mode: activate PST, paste using Ctrl+V, and submit. The model can identify multiple correct answers.
- Retro archive-style presentation with expandable reference notes. These are interface sections, not posts from real people.
- No login, password collection, software downloads or local command execution.

## Data and privacy

- Text entered or pasted into the search field is transmitted to the Cloudflare Worker and then to the OpenAI API to generate an explanation.
- Do not submit passwords, API keys, personal information, confidential material or other sensitive data.
- LinuxFrnds does not provide user accounts or an in-app conversation history.
- Processing and retention by external infrastructure providers are governed by their applicable terms and privacy controls.

## Deployment

- Frontend: GitHub Pages, deployed by `.github/workflows/pages.yml`.
- API: Cloudflare Worker configured by `wrangler.toml` in the repository root, with the Worker entry point at `worker/index.js`.
- The OpenAI API key must be configured as a Worker Secret named `OPENAI_API_KEY`; it must never be placed in frontend files or committed to GitHub.
- The frontend Worker URL is configured in `config.js`.

## Structure

- `index.html`, `styles.css`, `app.js`, `config.js`: static frontend.
- `worker/index.js`, `worker/wrangler.toml`, `worker/package.json`: stateless API proxy.
- `wrangler.toml`: root Wrangler configuration for Cloudflare Builds.
