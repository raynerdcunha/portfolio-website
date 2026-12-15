<p align="center">
  <a href="https://www.raynerdcunha.com"><img src="docs/readme-banner.svg" alt="Portfolio of Rayner Dcunha" width="100%"></a>
</p>

<p align="center">
  <a href="https://www.raynerdcunha.com"><img src="https://img.shields.io/badge/Live-www.raynerdcunha.com-ff7a3d?style=for-the-badge&logo=vercel&logoColor=white&labelColor=0c0e11" alt="Live site"></a>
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

The source code for [www.raynerdcunha.com](https://www.raynerdcunha.com), the personal portfolio of Rayner Dcunha, a Computer Engineering Co-Op student at the University of Alberta.

It is a multi-page static site with a light and a dark theme, built with no framework and no build step. Three small Vercel serverless functions handle the contact form, a live LeetCode stat and the weather panel.

## Stack

HTML, CSS and JavaScript, GSAP with ScrollTrigger and pdf.js for the resume viewer (both bundled), SVG and Canvas, Google Apps Script for contact email delivery, and Vercel for hosting.

## Run it locally

```bash
git clone https://github.com/raynerdcunha/portfolio-website.git
cd portfolio-website
make serve
```

`make serve` starts a static server with `python3 -m http.server 8000`. Open http://localhost:8000. A plain static server does not run the functions in `api/`, so locally the LeetCode stat shows fallback numbers, the weather shows a dash and the contact form cannot send. Use `make dev`, which runs `vercel dev`, to test those.

## Deploy

Import the repo into Vercel with the framework preset set to Other and no build command. Set the `CONTACT_SCRIPT_URL` environment variable to the web app URL of `google-apps-script/contact-form-receiver.gs`. Optionally set `CONTACT_SHARED_SECRET` in Vercel and `SHARED_SECRET` in the script properties.

## License

The code (HTML, CSS, JavaScript and the Apps Script) is under the [MIT License](LICENSE). The name, biography, experience, project descriptions, resume, photos and RD branding are © 2026 Rayner Dcunha, all rights reserved. GSAP in `assets/vendor/` is © GreenSock and used under the GSAP Standard License. pdf.js in `assets/vendor/` is licensed under the Apache License 2.0 (see `assets/vendor/pdfjs-LICENSE.txt`).
