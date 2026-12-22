# Video admin Worker setup

The admin page is hosted on GitHub Pages; this Worker keeps the admin password and GitHub token off the public site. Admin users sign in with the shared password and do not need GitHub accounts.

## One-time setup

1. In GitHub, create a fine-grained personal access token limited to the `soggyfox/yoga` repository, with **Contents: Read and write** and **Actions: Read and write** permissions. The Worker uses it to update `public_html/videos.json` and dispatch the Pages workflow.
2. Install Wrangler or use `npx wrangler` and authenticate it to the Cloudflare account that will host the Worker.
3. From this directory, deploy the Worker:

   ```powershell
   npx wrangler deploy
   ```

   Copy the `workers.dev` URL reported by Wrangler.
4. Set the Worker secrets from this directory. Wrangler prompts for each value:

   ```powershell
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put GITHUB_TOKEN
   ```

   Use a unique, strong password (a long passphrase is easier to remember). These are Worker secrets, not values to add to this repository. Setting either secret deploys a new Worker version.
5. Replace the placeholder in [../../pages/manage-videos-config.js](../../pages/manage-videos-config.js) with the Worker URL followed by no path (for example `https://syt-video-admin.example-subdomain.workers.dev`). Commit and push this change to `master` to publish the admin page configuration.
6. Open `https://www.sohamyogatherapies.com/manage-videos` and sign in with the admin password. The Worker accepts browser requests only from `https://www.sohamyogatherapies.com`; update `ALLOWED_ORIGIN` in `wrangler.toml` only if the site uses a different origin, then redeploy.

The Worker rate-limits API requests to 10 per minute per client IP. Cloudflare's rate limiting is approximate and applies per data-center location.

## Maintenance

- Change the shared admin password with `npx wrangler secret put ADMIN_PASSWORD`.
- Rotate the GitHub token with `npx wrangler secret put GITHUB_TOKEN`.
- The Worker writes video-list changes directly to `master`; the resulting push starts the normal GitHub Pages deployment. **Republish now** dispatches that deployment without changing the list.
- To disable this admin surface, remove its link from the members' page and disable or delete the Worker in Cloudflare.

## Local test

```powershell
npm test
```
