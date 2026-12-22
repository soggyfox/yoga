# Soham Yoga Therapies

The website is deployed from `master` by the [GitHub Pages workflow](.github/workflows/pages.yml). In **Settings → Pages**, keep the publishing source set to **GitHub Actions** and the custom domain set to `www.sohamyogatherapies.com`.

Edit the website in `public_html/`. The workflow publishes its HTML and assets at the domain root, not under `/public_html/`. GitHub Pages does not run PHP, so the legacy PHP files are not deployed.

## Members' videos

The members' page is [pages/login.html](pages/login.html), served at `/login`. Members enter the member password to see the videos.

- **Manage videos:** use the **Manage Videos (Admin)** link on the members' page and sign in with the separate admin password. Add a YouTube URL or ID, use **Edit** to replace a video without changing its position, use **Remove** to delete it from the list, or drag a video (or use its ↑/↓ arrows) to change the order members see. Each video is listed by its YouTube title with its link in brackets; private videos show as "Private or unavailable video". **Republish now** triggers a fresh deployment without changing the list. Admins do not need GitHub accounts to use the page.
- **Set up admin access once:** deploy the Cloudflare Worker in [workers/video-admin](workers/video-admin/README.md), configure the Worker URL in [pages/manage-videos-config.js](pages/manage-videos-config.js), and publish that change. Changes to the list commit directly to [public_html/videos.json](public_html/videos.json) and automatically trigger the Pages workflow.
- **Change the admin password:** run `npx wrangler secret put ADMIN_PASSWORD` from `workers/video-admin`, then enter a new strong password. The website's member password remains the `MEMBER_PASSWORD` Actions secret; changing it requires republishing.

During deployment the video list is encrypted with the member password, so the published site only shows the videos after the correct password is entered. Because this repository is public, `videos.json` itself can still be read on GitHub; keep the YouTube videos **Unlisted** rather than relying on the password alone.

## Testing locally

Run `node scripts/dev-server.mjs` from the repository root, then open http://localhost:8080/login (member password `member`) or http://localhost:8080/manage-videos (admin password `admin`). Set `MEMBER_PASSWORD`, `ADMIN_PASSWORD`, or `PORT` to override these defaults. The server builds the site the same way the Pages workflow does and stands in for the admin Worker: add, edit, and remove change `public_html/videos.json` in your working copy only, so commit and push it to publish.
