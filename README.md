# Soham Yoga Therapies

The website is deployed from `master` by the [GitHub Pages workflow](.github/workflows/pages.yml). In **Settings → Pages**, keep the publishing source set to **GitHub Actions** and the custom domain set to `www.sohamyogatherapies.com`.

Edit the website in `public_html/`. The workflow publishes its HTML and assets at the domain root, not under `/public_html/`. GitHub Pages does not run PHP, so the legacy PHP files are not deployed.

## Members' videos

The members' page is [pages/login.html](pages/login.html), served at `/login`. Members enter the member password to see the videos.

- **Manage videos:** use the **Manage Videos (Admin)** link on the members' page (`/manage-videos`) and sign in with the admin password. Add a YouTube URL or ID, use **Edit** to replace a video without changing its position, use **Remove** to delete it, or drag a video (or use its ↑/↓ arrows) to change the order members see. Each video is listed by its YouTube title with its link in brackets; private videos show as "Private or unavailable video". Every change is committed to [public_html/videos.json](public_html/videos.json) and republishes the site automatically; **Republish now** starts a fresh deployment without changing the list. Admins do not need GitHub accounts.
- **Change the members' password:** on the admin page, enter the new password under **Members' password** and choose **Set members' password**. It is committed to [public_html/member-password.enc.json](public_html/member-password.enc.json), encrypted with the admin password, and replaces the `MEMBER_PASSWORD` secret once the site republishes (a few minutes). Tell members the new password; the old one stops working.
- **Set up admin access once:** add two secrets at https://github.com/soggyfox/yoga/settings/secrets/actions, then republish (Actions → Deploy website to GitHub Pages → Run workflow):
  - `ADMIN_SECRET`: the admin password. Use a long passphrase, because it protects a token that can change this repository.
  - `ADMIN_GITHUB_TOKEN`: a fine-grained personal access token created at https://github.com/settings/personal-access-tokens/new with **Repository access → Only select repositories → soggyfox/yoga** and the repository permissions **Contents: Read and write** and **Actions: Read and write**.
- **Change the admin password or token:** update the secret, then republish. After changing the admin password, set the members' password again on the admin page: until you do, the site falls back to the `MEMBER_PASSWORD` secret, because the saved members' password was encrypted with the old admin password. When the token expires, the admin page says GitHub rejected it; create a new token and update `ADMIN_GITHUB_TOKEN`.

During deployment the video list is encrypted with the member password, and the admin token with the admin password, so the published site only reveals them to someone who enters the correct password. Because this repository is public, `videos.json` itself can still be read on GitHub; keep the YouTube videos **Unlisted** rather than relying on the password alone.

## Testing locally

Run `node scripts/dev-server.mjs` from the repository root, then open http://localhost:8080/login (member password `member`) or http://localhost:8080/manage-videos (admin password `admin`). Set `MEMBER_PASSWORD`, `ADMIN_PASSWORD`, or `PORT` to override these defaults. The server builds the site the same way the Pages workflow does and stands in for GitHub: admin changes are saved to `public_html/videos.json` and `public_html/member-password.enc.json` in your working copy only, so commit and push it to publish. Run the tests with `node --test scripts/`.
