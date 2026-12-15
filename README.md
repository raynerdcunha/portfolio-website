<p align="center">
  <img src="docs/readme-banner.svg" alt="Portfolio website banner" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Code-MIT-4d8dff?style=for-the-badge&labelColor=0c0e11" alt="MIT License"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="JavaScript">
  <img src="https://img.shields.io/badge/GSAP-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="GSAP">
  <img src="https://img.shields.io/badge/SVG%20%2F%20Canvas-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="SVG / Canvas">
  <img src="https://img.shields.io/badge/Google%20Apps%20Script-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="Google Apps Script">
  <img src="https://img.shields.io/badge/Vercel-0c0e11?style=flat-square&labelColor=0c0e11&color=0c0e11&logoColor=white" alt="Vercel">
</p>

# Portfolio Website

Source for a personal portfolio site: a multi-page static site with light and dark themes, plus three Vercel serverless functions in `api/` that back the contact form, a LeetCode stat and the weather panel.

The site uses no framework and no build step. Every page is plain HTML, CSS and JavaScript that Vercel serves as-is.

## Stack

HTML, CSS and JavaScript on the front end. GSAP with ScrollTrigger and pdf.js are vendored in `assets/vendor/`, and the graphics use SVG and Canvas. The three API functions are Node.js on Vercel. Contact emails are delivered by a Google Apps Script web app.

## Layout

- `index.html`, `experience/`, `projects/`, `skills/`, `resume/`, `contact/`, `404.html`: the pages
- `assets/css/` and `assets/js/`: styles and page scripts
- `assets/vendor/`: bundled GSAP and pdf.js
- `assets/fonts/`, `assets/images/`, `assets/resume/`: fonts, images and the resume PDF
- `api/`: `contact.js`, `leetcode.js`, `weather.js`, and `not-found.js`, which answers any other `/api/*` path with a 404
- `google-apps-script/contact-form-receiver.gs`: the script the contact function forwards to
- `vercel.json`: clean URLs, rewrites for unknown `/api` paths, and security and cache headers

## Run it locally

```bash
git clone https://github.com/raynerdcunha/portfolio-website.git
cd portfolio-website
make serve
```

Prerequisites: Python 3 for `make serve`, and Node.js (for `npx`) for `make dev`.

### Make targets

| Target | Command | Use |
| --- | --- | --- |
| `make serve` | `python3 -m http.server 8000` | Serve the static pages at http://localhost:8000 |
| `make dev` | `npx vercel dev` | Serve the pages and run the `api/` functions like Vercel does |

`make serve` runs no `api/` functions. The LeetCode stat keeps its built-in numbers, the weather panel shows `-` with "Weather unavailable", and the contact form shows an error instead of sending. `make dev` needs Node.js and the Vercel CLI, which `npx` fetches. It may ask you to log in and link a Vercel project the first time it runs. The contact function still needs `CONTACT_SCRIPT_URL` set in the environment to forward messages.

## Deploy

1. Import the repo into Vercel with the framework preset set to Other and no build command.
2. Deploy `google-apps-script/contact-form-receiver.gs` as a Google Apps Script web app. Mail is sent to the script owner's address, and the script posts a confirmation to the visitor.
3. In the Vercel project, set `CONTACT_SCRIPT_URL` to the web app URL from step 2. Without it, `api/contact.js` returns 503 and the form cannot send.
4. Optional: set a shared secret. Put the same value in Vercel as `CONTACT_SHARED_SECRET` and in the script's properties as `SHARED_SECRET`. The script rejects requests whose `token` does not match only when `SHARED_SECRET` is set.

`.vercelignore` leaves out `google-apps-script/`, `docs/` and this README from the deployed site.

## License

The code (HTML, CSS, JavaScript and the Apps Script) is under the [MIT License](LICENSE). The written content, resume, photos and branding are not covered by that license and are all rights reserved. Third-party files keep their own licenses: the fonts in `assets/fonts/` and the pdf.js files in `assets/vendor/` ship with their license texts.
