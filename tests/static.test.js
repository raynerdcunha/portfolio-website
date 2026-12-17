const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./helpers');

const SITE_ORIGIN_PATTERN = /^https:\/\/[a-z0-9.-]+\/?/i;
const NOINDEX_PAGES = ['404.html'];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function toRel(full) {
  return path.relative(ROOT, full).split(path.sep).join('/');
}

function findHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findHtml(full);
    return entry.name.endsWith('.html') ? [toRel(full)] : [];
  });
}

function isFile(full) {
  try {
    return fs.statSync(full).isFile();
  } catch (e) {
    return false;
  }
}

function resolveLocal(baseDir, target) {
  const clean = decodeURIComponent(target.split('#')[0].split('?')[0]);
  const start = clean.startsWith('/') ? ROOT : baseDir;
  const rel = clean.replace(/^\/+/, '');
  const candidates = rel === ''
    ? [path.join(start, 'index.html')]
    : [path.join(start, rel), path.join(start, rel + '.html'), path.join(start, rel, 'index.html')];
  return candidates.find(isFile) || null;
}

function routeToFile(urlPath) {
  return resolveLocal(ROOT, urlPath);
}

const PAGES = findHtml(ROOT);

function titleOf(rel) {
  const match = read(rel).match(/<title>([^<]*)<\/title>/i);
  return match ? match[1].trim() : '';
}

function robotsContentOf(rel) {
  const tags = read(rel).match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi) || [];
  return tags.map((tag) => (tag.match(/\bcontent=["']([^"']*)["']/i) || [])[1] || '').join(' ');
}

function sitemapEntries() {
  const xml = read('sitemap.xml');
  const blocks = xml.match(/<url>[\s\S]*?<\/url>/g) || [];
  return blocks.map((block) => ({
    loc: (block.match(/<loc>([^<]+)<\/loc>/) || [])[1],
    lastmod: (block.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1]
  }));
}

describe('sitemap.xml', () => {
  it('declares the sitemap namespace and is a well formed urlset', () => {
    const xml = read('sitemap.xml');
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
    assert.match(xml, /<\/urlset>\s*$/);
    assert.equal((xml.match(/<url>/g) || []).length, (xml.match(/<\/url>/g) || []).length);
    assert.equal(xml.match(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/), null);
  });

  it('lists unique https URLs on one origin with valid lastmod dates', () => {
    const entries = sitemapEntries();
    assert.ok(entries.length > 0);
    const locs = entries.map((e) => e.loc);
    assert.equal(new Set(locs).size, locs.length);
    const origin = new URL(locs[0]).origin;
    for (const entry of entries) {
      assert.ok(entry.loc, 'every url has a loc');
      assert.match(entry.loc, SITE_ORIGIN_PATTERN);
      assert.equal(new URL(entry.loc).origin, origin);
      assert.match(entry.lastmod || '', /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(!Number.isNaN(Date.parse(entry.lastmod)), `valid date ${entry.lastmod}`);
    }
  });

  it('points every entry at an existing HTML page that is indexable', () => {
    for (const entry of sitemapEntries()) {
      const file = routeToFile(new URL(entry.loc).pathname);
      assert.ok(file, `no page for ${entry.loc}`);
      assert.ok(file.endsWith('.html'));
      assert.ok(!robotsContentOf(toRel(file)).includes('noindex'), `${entry.loc} is noindex`);
    }
  });

  it('lists every indexable HTML page', () => {
    const listed = new Set(sitemapEntries().map((e) => toRel(routeToFile(new URL(e.loc).pathname))));
    const indexable = PAGES.filter((rel) => !robotsContentOf(rel).includes('noindex'));
    assert.deepEqual(indexable.filter((rel) => !listed.has(rel)), []);
  });
});

describe('robots.txt', () => {
  const lines = read('robots.txt').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

  it('uses only known directives with values', () => {
    for (const line of lines) {
      assert.match(line, /^(User-agent|Allow|Disallow|Sitemap|Crawl-delay|Host):\s*\S/i, line);
    }
  });

  it('has a wildcard user-agent group', () => {
    assert.ok(lines.some((l) => /^User-agent:\s*\*$/i.test(l)));
  });

  it('declares a sitemap that exists and lives on the same origin as its entries', () => {
    const sitemapLines = lines.filter((l) => /^Sitemap:/i.test(l));
    assert.equal(sitemapLines.length, 1);
    const url = new URL(sitemapLines[0].replace(/^Sitemap:\s*/i, ''));
    assert.equal(url.pathname, '/sitemap.xml');
    assert.ok(isFile(path.join(ROOT, 'sitemap.xml')));
    for (const entry of sitemapEntries()) {
      assert.equal(new URL(entry.loc).origin, url.origin);
    }
  });

  it('does not disallow any sitemap page', () => {
    const disallows = lines.filter((l) => /^Disallow:/i.test(l)).map((l) => l.replace(/^Disallow:\s*/i, ''));
    for (const entry of sitemapEntries()) {
      const pathname = new URL(entry.loc).pathname;
      for (const rule of disallows) {
        assert.ok(!(rule && pathname.startsWith(rule)), `${pathname} blocked by ${rule}`);
      }
    }
  });
});

describe('HTML pages', () => {
  it('finds at least one page', () => {
    assert.ok(PAGES.length > 0);
  });

  for (const page of PAGES) {
    it(`${page} has a non-empty title`, () => {
      assert.ok(titleOf(page).length > 0);
    });
  }

  for (const page of PAGES) {
    it(`${page} has only local links and sources that resolve`, () => {
      const html = read(page);
      const base = path.dirname(path.join(ROOT, page));
      const values = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
      const local = values.filter((v) => v && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(v));
      const broken = local.filter((v) => !resolveLocal(base, v));
      assert.deepEqual(broken, []);
    });
  }

  it('finds local links to check', () => {
    const count = PAGES.reduce((n, page) => {
      const values = [...read(page).matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
      return n + values.filter((v) => v.startsWith('/')).length;
    }, 0);
    assert.ok(count > 0);
  });

  it('keeps noindex to the intended pages only', () => {
    const noindex = PAGES.filter((page) => robotsContentOf(page).includes('noindex'));
    assert.deepEqual(noindex.sort(), [...NOINDEX_PAGES].sort());
  });
});
