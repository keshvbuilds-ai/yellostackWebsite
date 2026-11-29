import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.ok(fs.existsSync(path.join(root, '.next', 'BUILD_ID')), 'Run npm run build before SEO validation.');
const port = await new Promise((resolve, reject) => {
  const listener = net.createServer();
  listener.once('error', reject);
  listener.listen(0, '127.0.0.1', () => {
    const address = listener.address();
    listener.close(() => resolve(address.port));
  });
});
const base = `http://127.0.0.1:${port}`;
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const server = spawn(process.execPath, [nextBin, 'start', '--hostname', '127.0.0.1', '--port', String(port)], {
  cwd: root, env: { ...process.env, NODE_ENV: 'production', DEPLOYMENT_ENV: 'production', VERCEL_ENV: '' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput = (serverOutput + chunk).slice(-4000); });
server.stderr.on('data', chunk => { serverOutput = (serverOutput + chunk).slice(-4000); });

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(`Production server exited early:\n${serverOutput}`);
    try { const response = await fetch(base); if (response.status === 200) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, `Production server did not become ready:\n${serverOutput}`);

  const robotsResponse = await fetch(`${base}/robots.txt`);
  assert.equal(robotsResponse.status, 200, 'robots.txt must return 200');
  const robots = await robotsResponse.text();
  assert.match(robots, /User-agent:\s*\*/i);
  assert.match(robots, /Allow:\s*\//i);
  assert.match(robots, /Disallow:\s*\/admin/i);
  assert.match(robots, /Disallow:\s*\/api\//i);
  assert.match(robots, /Sitemap:\s*https:\/\/www\.yellostack\.com\/sitemap\.xml/i);
  assert.doesNotMatch(robots, /Disallow:\s*\/\s*(?:\r?\n|$)/i, 'production must not block the site');

  const arabicHomeResponse = await fetch(base, { headers: { cookie: 'ys-locale=ar' } });
  const arabicHome = await arabicHomeResponse.text();
  assert.equal(arabicHomeResponse.status, 200);
  assert.match(arabicHome, /<html[^>]*lang="ar"[^>]*dir="rtl"/i, 'Arabic response must expose Arabic language and direction');
  assert.match(arabicHome, /<title>[^<]*[\u0600-\u06FF][^<]*<\/title>/, 'Arabic homepage title must be localized');
  assert.match(arabicHome, /<meta\s+name="description"\s+content="[^"]*[\u0600-\u06FF][^"]*"/i, 'Arabic homepage description must be localized');
  assert.match(arabicHome, /<link\s+rel="canonical"\s+href="https:\/\/www\.yellostack\.com"/i, 'Arabic cookie view must retain the stable canonical URL');

  const arabicBlogResponse = await fetch(`${base}/blog`, { headers: { cookie: 'ys-locale=ar' } });
  const arabicBlog = await arabicBlogResponse.text();
  assert.equal(arabicBlogResponse.status, 200, 'Arabic blog listing must return 200');
  assert.match(arabicBlog, /<html[^>]*lang="ar"[^>]*dir="rtl"/i, 'Arabic blog listing must expose Arabic language and direction');
  assert.match(arabicBlog, /<title>[^<]*[\u0600-\u06FF][^<]*<\/title>/, 'Arabic blog title metadata must be localized');
  assert.match(arabicBlog, /<meta\s+name="description"\s+content="[^"]*[\u0600-\u06FF][^"]*"/i, 'Arabic blog description metadata must be localized');
  assert.match(arabicBlog, /<link\s+rel="canonical"\s+href="https:\/\/www\.yellostack\.com\/blog"/i, 'Arabic blog listing must retain its canonical URL');

  const sitemapResponse = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemapResponse.status, 200, 'sitemap.xml must return 200');
  assert.match(sitemapResponse.headers.get('content-type') || '', /xml/i);
  const xml = await sitemapResponse.text();
  assert.match(xml, /^<\?xml[^>]*\?>\s*<urlset\b/s);
  assert.match(xml, /<\/urlset>\s*$/);
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1].replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>'));
  assert.ok(locations.length >= 10, `Expected current public routes in sitemap; received ${locations.length}`);
  assert.equal(new Set(locations).size, locations.length, 'Sitemap must not contain duplicate URLs');

  const titleOwners = new Map();
  const descriptionOwners = new Map();
  const checkedLinks = new Set();
  const checkedImages = new Set();
  for (const location of locations) {
    const canonical = new URL(location);
    assert.equal(canonical.origin, 'https://www.yellostack.com', `Unexpected sitemap hostname: ${location}`);
    assert.equal(canonical.search, '', `Sitemap URL must not have query: ${location}`);
    assert.equal(canonical.hash, '', `Sitemap URL must not have fragment: ${location}`);
    assert.ok(canonical.pathname === '/' || !canonical.pathname.endsWith('/'), `Non-normalized path: ${location}`);

    const response = await fetch(new URL(canonical.pathname, base));
    assert.equal(response.status, 200, `Sitemap route did not resolve: ${location} (${response.status})`);
    const html = await response.text();
    const title = html.match(/<title>(.*?)<\/title>/is)?.[1]?.replace(/\s+/g, ' ').trim();
    const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim();
    const canonicalTag = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    const ogTitle = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i)?.[1];
    const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i)?.[1];
    const twitterCard = html.match(/<meta\s+name="twitter:card"\s+content="([^"]*)"/i)?.[1];
    assert.ok(title, `Missing title: ${location}`);
    assert.ok(description && description.length >= 30, `Missing/short description: ${location}; tag=${html.match(/<meta\b[^>]*description[^>]*>/i)?.[0] || 'none'}`);
    const normalizeCanonical = value => {
      const url = new URL(value);
      const pathname = url.pathname === '/' ? '' : url.pathname.replace(/\/$/, '');
      return `${url.origin}${pathname}`;
    };
    assert.equal(normalizeCanonical(canonicalTag || ''), normalizeCanonical(location), `Canonical does not match sitemap location: ${location}`);
    assert.ok(ogTitle, `Missing Open Graph title: ${location}`);
    assert.ok(ogImage, `Missing Open Graph image: ${location}`);
    assert.equal(twitterCard, 'summary_large_image', `Missing Twitter card: ${location}`);
    assert.doesNotMatch(html, /<meta\s+name="robots"\s+content="noindex/i, `Sitemap route is noindex: ${location}`);
    assert.ok(html.includes('<main') || canonical.pathname === '/', `Likely soft 404 without main content: ${location}`);

    const normalizedTitle = title.toLocaleLowerCase();
    const normalizedDescription = description.toLocaleLowerCase();
    assert.ok(!titleOwners.has(normalizedTitle), `Duplicate title: ${title} (${titleOwners.get(normalizedTitle)} and ${location})`);
    assert.ok(!descriptionOwners.has(normalizedDescription), `Duplicate description (${descriptionOwners.get(normalizedDescription)} and ${location})`);
    titleOwners.set(normalizedTitle, location);
    descriptionOwners.set(normalizedDescription, location);

    const socialImage = new URL(ogImage);
    if (socialImage.origin === 'https://www.yellostack.com' && !checkedImages.has(socialImage.pathname)) {
      const imageResponse = await fetch(new URL(socialImage.pathname, base));
      assert.equal(imageResponse.status, 200, `Social image unavailable: ${ogImage}`);
      checkedImages.add(socialImage.pathname);
    }

    for (const anchor of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
      const raw = anchor[1].replaceAll('&amp;', '&');
      if (!raw.startsWith('/') && !raw.startsWith('https://www.yellostack.com/')) continue;
      const target = new URL(raw, base);
      if (target.origin === 'https://www.yellostack.com') {
        target.hostname = '127.0.0.1';
        target.port = String(port);
        target.protocol = 'http:';
      }
      if (target.origin !== base) continue;
      target.search = '';
      target.hash = '';
      checkedLinks.add(target.href);
    }
  }

  for (const link of checkedLinks) {
    const response = await fetch(link);
    assert.ok(response.status >= 200 && response.status < 400, `Broken internal link ${link}: ${response.status}`);
  }

  const missing = await fetch(`${base}/__seo-validation-route-that-does-not-exist__`);
  assert.equal(missing.status, 404, 'Unknown routes must return an actual 404');
  const missingHtml = await missing.text();
  assert.match(missingHtml, /noindex/i, 'Unknown routes must not be indexable');

  const previewPort = await new Promise((resolve, reject) => {
    const listener = net.createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const address = listener.address();
      listener.close(() => resolve(address.port));
    });
  });
  const previewServer = spawn(process.execPath, [nextBin, 'start', '--hostname', '127.0.0.1', '--port', String(previewPort)], {
    cwd: root, env: { ...process.env, NODE_ENV: 'production', DEPLOYMENT_ENV: 'preview', VERCEL_ENV: '' }, stdio: 'ignore',
  });
  try {
    const previewBase = `http://127.0.0.1:${previewPort}`;
    let previewReady = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (previewServer.exitCode !== null) throw new Error('Preview SEO test server exited early.');
      try { if ((await fetch(`${previewBase}/robots.txt`)).status === 200) { previewReady = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    assert.ok(previewReady, 'Preview robots route must become available.');
    const previewRobotsResponse = await fetch(`${previewBase}/robots.txt`);
    assert.equal(previewRobotsResponse.status, 200, 'Preview robots.txt must return 200');
    const previewRobots = await previewRobotsResponse.text();
    assert.match(previewRobots, /Disallow:\s*\/\s*$/im, 'Preview robots must block crawling');
    assert.doesNotMatch(previewRobots, /^Sitemap:/im, 'Preview robots must not advertise the production sitemap');
  } finally {
    previewServer.kill('SIGTERM');
  }

  console.log(`SEO checks passed: production and preview robots, sitemap (${locations.length} canonical routes), metadata uniqueness, route status, and ${checkedLinks.size} internal links.`);
} catch (error) {
  console.error(error);
  if (serverOutput) console.error(serverOutput);
  process.exitCode = 1;
} finally {
  server.kill('SIGTERM');
}
