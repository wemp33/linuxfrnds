# LinuxFrnds

Retro-styled static shell reference board. GitHub Pages hosts the frontend; a small stateless Cloudflare Worker securely proxies OpenAI API requests so the API key is never exposed in public browser code.

## Features

- Bash/Unix command explanations in Polish, including examples, steps and side-effect warnings.
- Multiple-choice question mode: click the blue PST square, paste using Ctrl+V, check the last three characters, then press Enter. Multiple answers may be correct.
- Clicking the LinuxFrnds logo resets the page and clears the current result.
- Strict JSON Schema responses with validation and user-friendly error handling.
- No command execution, user accounts, forum database, message storage or history.

## GitHub Pages

Open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**. The workflow in `.github/workflows/pages.yml` deploys the root directory on each push to `main`.

The first attempt to enable Pages was blocked because the connected GitHub integration cannot create the Pages site through the repository settings API. The repository code and deploy workflow are already present; the owner must select **GitHub Actions** once in the Pages settings. After that, a push to `main` starts the deployment.

Expected URL: https://wemp33.github.io/linuxfrnds/

## AI API setup

The frontend is static. Cloudflare Worker is only a stateless API proxy; it does not create a real forum. A server-side proxy is required to keep the OpenAI API key out of the public repository and browser.

1. Install Node.js and Wrangler: `npm install -g wrangler`.
2. Run `wrangler login`.
3. In `worker/`, run `wrangler secret put OPENAI_API_KEY` and paste your OpenAI API key into the terminal prompt.
4. Run `wrangler deploy`.
5. Set the resulting `workers.dev` URL in `config.js` as `window.LINUXFRNDS_API_URL` and commit the change.

The Worker uses the Responses API and strict JSON output with model `gpt-6.3-astra`. It reads `OPENAI_MODEL` and `SITE_ORIGIN` from `worker/wrangler.toml`.

## Security and cost

The Worker applies a simple rate limit of 10 requests per IP address per minute. CORS is not authentication and does not stop direct HTTP clients. Set an OpenAI project spending limit or alert before sharing widely. Inputs are limited to 5,000 characters; outputs are limited to 1,200 tokens.

## Structure

- `index.html`, `styles.css`, `app.js`, `config.js`: static frontend.
- `worker/index.js`, `worker/wrangler.toml`, `worker/package.json`: stateless API proxy.
