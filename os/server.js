/* =========================================================
   欲海星辰 OS · 本机代理服务（家庭 IP 出口）
   ---------------------------------------------------------
   作用：内置浏览器不再依赖失效的公共 CORS 代理
   （allorigins / codetabs）和被墙的 DuckDuckGo，
   搜索与抓页改从「你自己家的网络」发起：
     /api/search?q=…   搜索（必应 RSS → 百度 → DuckDuckGo 兜底）
     /api/proxy?url=…  抓网页原文（阅读模式用）
     /api/frame?url=…  重写后同源代开网页（页面模式 iframe 兜底）
   其余路径按静态文件伺服：项目根（官网首页）+ 本目录挂 /os/ 路径。

   零依赖，Node 18+（内置 fetch）。
   启动：  node server.js          （默认 8080，PORT=xxxx 可改）
   访问：  http://<本机或局域网IP>:8080/
   ========================================================= */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = Number(process.env.PORT || 8080);
const ROOT = path.join(__dirname, '..');   // 项目根目录：8080 同时提供官网首页与 Web OS
const OS_ROOT = __dirname;                 // Web OS 目录（挂在 /os/ 路径下）
const HOST = process.env.HOST || '0.0.0.0';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const MAX_BYTES = 4 * 1024 * 1024; // 单次抓取上限 4MB

/* ---------- 小工具 ---------- */

function fetchPage(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 12000);
  return fetch(url, {
    redirect: 'follow',
    signal: ctrl.signal,
    headers: {
      'User-Agent': UA,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.6'
    }
  }).finally(() => clearTimeout(timer));
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}

function stripTags(s) {
  return decodeEntities(String(s || '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

function unwrapDDG(href) {
  try {
    const u = new URL(href, 'https://duckduckgo.com');
    const uddg = u.searchParams.get('uddg');
    return uddg ? uddg : href;
  } catch (e) { return href; }
}

/* ---------- 搜索引擎解析 ---------- */

function parseBingRss(xml) {
  const out = [];
  const items = String(xml).match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const item of items) {
    const title = stripTags((item.match(/<title>([\s\S]*?)<\/title>/) || [])[1]);
    let link = stripTags((item.match(/<link>([\s\S]*?)<\/link>/) || [])[1]);
    const snippet = stripTags((item.match(/<description>([\s\S]*?)<\/description>/) || [])[1]);
    if (!title || !/^https?:\/\//.test(link)) continue;
    link = link.replace(/^http:\/\/(www\.)?bing\.com:80\//, 'https://www.bing.com/');
    out.push({ title, url: link, snippet });
  }
  return out;
}

function parseBaidu(html) {
  const out = [];
  const re = /<h3[^>]*>\s*<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(String(html))) !== null) {
    const title = stripTags(m[2]);
    if (!title) continue;
    out.push({ title, url: m[1], snippet: '' });
  }
  return out;
}

function parseDDG(html) {
  const out = [];
  const re = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  const body = String(html);
  while ((m = re.exec(body)) !== null) {
    const title = stripTags(m[2]);
    const url = unwrapDDG(decodeEntities(m[1]));
    if (!title || !/^https?:\/\//.test(url)) continue;
    out.push({ title, url, snippet: '' });
  }
  // 尝试补充摘要
  const snipRe = /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  let i = 0, s;
  while ((s = snipRe.exec(body)) !== null && i < out.length) {
    out[i].snippet = stripTags(s[1]); i++;
  }
  return out;
}

const ENGINES = [
  { name: 'bing',  build: (q) => 'https://www.bing.com/search?q=' + encodeURIComponent(q) + '&format=rss&count=20', parse: parseBingRss },
  { name: 'baidu', build: (q) => 'https://www.baidu.com/s?wd=' + encodeURIComponent(q) + '&rn=20', parse: parseBaidu },
  { name: 'ddg',   build: (q) => 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), parse: parseDDG }
];

async function doSearch(query) {
  for (const eng of ENGINES) {
    try {
      const res = await fetchPage(eng.build(query), 10000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      const results = eng.parse(text).filter((r) => r.url && !/www\.bing\.com\/search/i.test(r.url));
      // 去重
      const seen = new Set(); const clean = [];
      for (const r of results) {
        if (seen.has(r.url)) continue;
        seen.add(r.url); clean.push(r);
        if (clean.length >= 20) break;
      }
      if (clean.length) return { engine: eng.name, results: clean };
    } catch (e) { /* 换下一个引擎 */ }
  }
  return { engine: null, results: [] };
}

/* ---------- HTTP 服务 ---------- */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json'
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  let base = ROOT;
  if (rel === '/os') { res.writeHead(302, { Location: '/os/' }); return res.end(); }
  if (rel === '/os/' || rel.startsWith('/os/')) {
    base = OS_ROOT;
    rel = rel === '/os/' ? '/index.html' : rel.slice(3);
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const abs = path.normalize(path.join(base, rel));
  if (abs !== base && !abs.startsWith(base + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(abs, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(abs).pipe(res);
  });
}

function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(body);
}

function sendText(res, code, text, type) {
  res.writeHead(code, { 'Content-Type': type || 'text/html; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(text);
}

function guardURL(raw) {
  let u;
  try { u = new URL(raw); } catch (e) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  return u.href;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const p = u.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (p === '/api/search') {
      const q = (u.searchParams.get('q') || '').trim();
      if (!q) return sendJSON(res, 400, { error: '缺少 q 参数' });
      const data = await doSearch(q);
      if (!data.results.length) return sendJSON(res, 502, { error: '所有搜索引擎都失败了', engine: null, results: [] });
      return sendJSON(res, 200, { query: q, engine: data.engine, results: data.results });
    }

    if (p === '/api/proxy') {
      const target = guardURL(u.searchParams.get('url') || '');
      if (!target) return sendJSON(res, 400, { error: 'url 参数无效（仅支持 http/https）' });
      const r = await fetchPage(target, 15000);
      if (!r.ok) return sendJSON(res, 502, { error: 'HTTP ' + r.status });
      const buf = await r.arrayBuffer();
      if (buf.byteLength > MAX_BYTES) return sendJSON(res, 502, { error: '页面超过大小限制' });
      const ctype = r.headers.get('content-type') || 'text/html; charset=utf-8';
      return sendText(res, 200, new TextDecoder('utf-8').decode(buf), /charset/i.test(ctype) ? ctype : ctype + '; charset=utf-8');
    }

    if (p === '/api/frame') {
      const target = guardURL(u.searchParams.get('url') || '');
      if (!target) return sendText(res, 400, 'url 参数无效（仅支持 http/https）');
      const r = await fetchPage(target, 15000);
      if (!r.ok) return sendText(res, 502, '上游返回 HTTP ' + r.status);
      let html = await r.text();
      // 去掉站点自己的 CSP（它会拦掉注入的 <base> 与子资源）
      html = html.replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/ig, '');
      // 注入 <base>，让相对路径的 css/js/图片回到原站加载
      const base = '<base href="' + target.replace(/"/g, '&quot;') + '">';
      if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + base);
      else html = base + html;
      return sendText(res, 200, html);
    }

    if (p === '/api/ping') {
      return sendJSON(res, 200, { ok: true, name: 'yuseaseeker-os-proxy', home: true });
    }

    if (p.startsWith('/api/')) {
      return sendJSON(res, 404, { error: '未知接口' });
    }

    return serveStatic(req, res, p);
  } catch (e) {
    const msg = (e && e.name === 'AbortError') ? '上游超时' : String((e && e.message) || e);
    if (p.startsWith('/api/')) return sendJSON(res, 502, { error: msg });
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('服务器错误：' + msg);
  }
});

server.listen(PORT, HOST, () => {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const n of list || []) {
      if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
    }
  }
  console.log('欲海星辰服务已启动（家庭 IP 出口）');
  console.log('  官网首页：  http://localhost:' + PORT + '/');
  console.log('  Web OS：    http://localhost:' + PORT + '/os/');
  ips.forEach((ip) => console.log('  局域网：    http://' + ip + ':' + PORT + '/  |  Web OS: http://' + ip + ':' + PORT + '/os/'));
  console.log('  接口：/api/search  /api/proxy  /api/frame  /api/ping');
});
