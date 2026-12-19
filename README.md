# Soham Yoga Therapies

The website is deployed from `master` by the [GitHub Pages workflow](.github/workflows/pages.yml). In **Settings → Pages**, keep the publishing source set to **GitHub Actions** and the custom domain set to `www.sohamyogatherapies.com`.

Edit the website in `public_html/`. The workflow publishes its HTML and assets at the domain root, not under `/public_html/`. GitHub Pages does not run PHP, so the legacy PHP files are not deployed.

## Members' videos

The members' page is [pages/login.html](pages/login.html), served at `/login`. Members enter the member password to see the videos.

- **Add or remove videos:** edit [public_html/videos.json](public_html/videos.json), a list of 11-character YouTube video IDs (from `youtube.com/watch?v=VIDEO_ID`), and commit to `master`. The "Manage Videos (Admin)" button on the members' page opens this file on GitHub.
- **Change the member password:** update the `MEMBER_PASSWORD` secret in **Settings → Secrets and variables → Actions**, then re-run the Pages workflow.

During deployment the video list is encrypted with the member password, so the published site only shows the videos after the correct password is entered. Because this repository is public, `videos.json` itself can still be read on GitHub; keep the YouTube videos **Unlisted** rather than relying on the password alone.
