<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <meta name="robots" content="noindex"/>
        <title>Sitemap | Rayner Dcunha</title>
        <link rel="icon" href="/assets/images/favicon-dark.svg" type="image/svg+xml"/>
        <link rel="stylesheet" href="/assets/css/sitemap.css"/>
      </head>
      <body>
        <main>
          <header>
            <img src="/assets/images/favicon-dark.svg" alt="" width="44" height="44"/>
            <div>
              <h1>Sitemap</h1>
              <p><xsl:value-of select="count(s:urlset/s:url)"/> pages on www.raynerdcunha.com</p>
            </div>
          </header>
          <table>
            <thead>
              <tr><th>Page</th><th>Last updated</th></tr>
            </thead>
            <tbody>
              <xsl:for-each select="s:urlset/s:url">
                <tr>
                  <td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td>
                  <td><xsl:value-of select="s:lastmod"/></td>
                </tr>
              </xsl:for-each>
            </tbody>
          </table>
          <p class="note">This file is read by search engines. People can use the site navigation instead.</p>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
