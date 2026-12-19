# Soham Yoga Therapies

The website is deployed from `master` by the [GitHub Pages workflow](.github/workflows/pages.yml). In **Settings → Pages**, keep the publishing source set to **GitHub Actions** and the custom domain set to `www.sohamyogatherapies.com`.

Edit the website in `public_html/`. The workflow publishes its HTML and assets at the domain root, not under `/public_html/`. GitHub Pages does not run PHP, so the workflow publishes [a contact page](pages/login.html) in place of the video login. The legacy PHP files are not deployed.
