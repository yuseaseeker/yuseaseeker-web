/* =========================================================
   欲海星辰 OS · Browser
   A self-contained, tabbed in-desktop browser with a
   reader mode that never leaves the window.
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const BM_KEY = 'yos.browser.bookmarks.v1';
  const HIST_KEY = 'yos.browser.history.v1';

  const DEFAULT_BOOKMARKS = [
    { title: '必应', url: 'https://www.bing.com', mark: 'B', color: '#d9e4ff', icon: 'search' },
    { title: '百度', url: 'https://www.baidu.com', mark: '百', color: '#ffe0c2', icon: 'search' },
    { title: '哔哩哔哩', url: 'https://www.bilibili.com', mark: 'B', color: '#ffd9ec', icon: 'palette' },
    { title: '少数派', url: 'https://sspai.com', mark: 'S', color: '#ffd9e8', icon: 'sparkle' },
    { title: '掘金', url: 'https://juejin.cn', mark: 'J', color: '#d9fff3', icon: 'terminal' },
    { title: 'MDN', url: 'https://developer.mozilla.org/zh-CN/', mark: 'M', color: '#e8e5ff', icon: 'book' }
  ];

  function loadJSON(key, fallback) {
    const v = YOS.storage.get(key, null);
    return v == null ? fallback : v;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; }
  }

  function isURL(value) {
    const v = value.trim();
    if (/^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(v)) return true;
    if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(v)) return true;
    if (/^localhost(:\d+)?(\/\S*)?$/.test(v)) return true;
    return false;
  }

  function normalizeURL(value) {
    let v = value.trim();
    if (!/^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(v)) v = 'https://' + v;
    try { return new URL(v).href; } catch (e) { return null; }
  }

  function sanitizeReaderHTML(html, baseUrl) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const title = (doc.title || '').trim();
    doc.querySelectorAll('script, style, noscript, iframe, object, embed, form, input, button, select, textarea, link, meta, svg, canvas, video, audio, nav, footer, aside, header').forEach((n) => n.remove());
    let root = doc.querySelector('article') || doc.querySelector('main') || doc.querySelector('[role="main"]') || doc.body;
    if (!root) root = doc.body;

    // Resolve links and images.
    root.querySelectorAll('a').forEach((a) => {
      let href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#')) { a.removeAttribute('href'); return; }
      try {
        href = new URL(href, baseUrl).href;
        // Unwrap common search redirects.
        try {
          const u = new URL(href);
          if (u.searchParams.get('uddg')) href = u.searchParams.get('uddg');
        } catch (e) { /* noop */ }
        a.setAttribute('href', href);
        a.setAttribute('target', '_self');
      } catch (e) {
        a.removeAttribute('href');
      }
    });
    root.querySelectorAll('img').forEach((img) => {
      let src = img.getAttribute('src') || img.getAttribute('data-src') || img.getAttribute('data-original') || '';
      if (!src) { img.remove(); return; }
      try {
        src = new URL(src, baseUrl).href;
        if (!/^https?:|^data:image\//.test(src)) { img.remove(); return; }
        img.setAttribute('src', src);
        img.removeAttribute('srcset');
        img.removeAttribute('width');
        img.removeAttribute('height');
      } catch (e) {
        img.remove();
      }
    });
    // Remove dangerous attributes.
    root.querySelectorAll('*').forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = attr.value || '';
        if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction') el.removeAttribute(attr.name);
        if ((name === 'href' || name === 'src') && /^javascript:/i.test(val)) el.removeAttribute(attr.name);
        if (name === 'style' && /(position\s*:\s*fixed|url\s*\()/i.test(val)) el.removeAttribute(attr.name);
      });
    });
    return { title, html: root.innerHTML, text: (root.innerText || '').trim() };
  }

  YOS.registerApp({
    id: 'browser',
    name: '浏览器',
    en: 'Browser',
    icon: 'browser',
    colors: ['#2b7de9', '#0b4f9e'],
    category: '网络',
    description: '在系统内浏览网页',
    width: 1200,
    height: 760,
    minWidth: 760,
    minHeight: 500,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('browser-host');
      let seq = 0;
      let tabs = [];
      let active = null;
      let bookmarks = loadJSON(BM_KEY, DEFAULT_BOOKMARKS);
      let history = loadJSON(HIST_KEY, []);
      let fetchCounter = 0;
      // 本机代理（server.js）只在本地运行时存在；纯静态托管时这里会是 false
      let localProxy = null;
      async function hasLocalProxy() {
        if (localProxy !== null) return localProxy;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 2500);
          const res = await fetch('/api/ping', { signal: controller.signal });
          clearTimeout(timer);
          const data = res.ok ? await res.json() : null;
          localProxy = !!(data && data.ok);
        } catch (e) {
          localProxy = false;
        }
        return localProxy;
      }

      body.innerHTML = `
        <div class="browser-shell">
          <div class="browser-tabbar">
            <div class="browser-tab-list"></div>
            <button class="browser-newtab" title="新建标签页">${YOS.icon('plus')}</button>
            <div class="browser-tabbar-tail"><span class="browser-window-dots"><i></i><i></i><i></i></span></div>
          </div>
          <div class="browser-toolbar">
            <div class="browser-nav">
              <button class="browser-icon-btn" data-nav="back" title="后退">${YOS.icon('arrowLeft')}</button>
              <button class="browser-icon-btn" data-nav="forward" title="前进">${YOS.icon('arrowRight')}</button>
              <button class="browser-icon-btn" data-nav="reload" title="刷新">${YOS.icon('refresh')}</button>
              <button class="browser-icon-btn" data-nav="home" title="主页">${YOS.icon('home')}</button>
            </div>
            <form class="browser-address-wrap">
              <span class="address-lock">${YOS.icon('lock')}</span>
              <input class="browser-address" type="text" spellcheck="false" autocomplete="off" placeholder="搜索或输入网址" aria-label="地址栏">
              <button type="button" class="address-action" data-action="bookmark" title="收藏当前页">${YOS.icon('star')}</button>
            </form>
            <div class="browser-tools">
              <button class="browser-icon-btn reader-toggle" data-nav="reader" title="切换阅读模式">${YOS.icon('book')}<span>阅读</span></button>
              <button class="browser-icon-btn" data-nav="menu" title="更多">${YOS.icon('more')}</button>
            </div>
          </div>
          <div class="browser-viewport"></div>
          <div class="browser-status">
            <span class="browser-status-left"><span class="browser-secure">${YOS.icon('shield')}</span><span class="browser-status-text">内嵌浏览 · 不跳转外部浏览器</span></span>
            <span class="browser-status-right"><span class="browser-mode-label">页面模式</span><span class="status-sep"></span><span>内置浏览器</span></span>
          </div>
          <div class="browser-menu" hidden></div>
        </div>`;

      const tabList = body.querySelector('.browser-tab-list');
      const viewport = body.querySelector('.browser-viewport');
      const address = body.querySelector('.browser-address');
      const menu = body.querySelector('.browser-menu');
      const readerToggle = body.querySelector('.reader-toggle');
      const modeLabel = body.querySelector('.browser-mode-label');
      const bookmarkBtn = body.querySelector('[data-action="bookmark"]');

      function saveBookmarks() { YOS.storage.set(BM_KEY, bookmarks); }
      function saveHistory() { YOS.storage.set(HIST_KEY, history.slice(-120)); }

      function homeTemplate() {
        const date = new Date();
        const hour = date.getHours();
        const greeting = hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 18 ? '下午好' : '晚上好';
        return `
          <div class="browser-home">
            <div class="browser-home-aurora"></div>
            <div class="browser-home-stars"></div>
            <div class="browser-home-inner">
              <div class="browser-home-brand">
                <span class="home-brand-mark">${YOS.logo(46)}</span>
                <div><span class="home-brand-name">浏览器</span><span class="home-brand-sub">YUSEASEEKER OS</span></div>
              </div>
              <div class="home-clock-row">
                <span class="home-greeting">${greeting}</span>
                <span class="home-date">${YOS.formatDate(date)}</span>
              </div>
              <h1 class="home-title">搜索<br><em>网页</em></h1>
              <form class="home-search">
                <span class="home-search-icon">${YOS.icon('search')}</span>
                <input type="text" placeholder="搜索或输入网址" aria-label="搜索">
                <button type="submit" title="前往">${YOS.icon('arrowRight')}</button>
              </form>
              <div class="home-chips">
                <button data-search="设计参考">设计参考</button>
                <button data-search="今日新闻">今日新闻</button>
                <button data-search="开发者 工具">开发者工具</button>
                <button data-search="天气预报">天气预报</button>
              </div>
              <div class="home-shortcuts">
                ${bookmarks.slice(0, 6).map((b) => `
                  <button class="home-shortcut" data-open-url="${YOS.escapeHTML(b.url)}" data-reader="true">
                    <span class="shortcut-mark" style="--mark-bg:${b.color || '#e7e4ff'}">${YOS.escapeHTML(b.mark || b.title.slice(0, 1))}</span>
                    <span><strong>${YOS.escapeHTML(b.title)}</strong><small>${YOS.escapeHTML(hostOf(b.url))}</small></span>
                    ${YOS.icon('arrowRight')}
                  </button>`).join('')}
              </div>
              <div class="home-footer">
                <span>${YOS.icon('info')} 家庭 IP 直连搜索 · 限制嵌入的站点自动代开</span>
                <span>页面始终在系统内打开</span>
              </div>
            </div>
          </div>`;
      }

      function createTab(url, options) {
        const opts = options || {};
        const id = 'tab_' + (++seq);
        const tab = {
          id,
          title: '新标签页',
          url: '',
          displayUrl: '',
          history: [],
          hIndex: -1,
          mode: 'home',
          loading: false,
          page: null,
          home: null,
          frameWrap: null,
          iframe: null,
          reader: null,
          loadingEl: null,
          errorEl: null,
          loadStamp: 0,
          searchQuery: '',
          proxyTried: false,
          closed: false
        };

        const page = document.createElement('div');
        page.className = 'browser-page';
        page.dataset.tab = id;
        page.innerHTML = `
          ${homeTemplate()}
          <div class="browser-frame-wrap" hidden>
            <iframe class="browser-frame" sandbox="allow-scripts allow-same-origin allow-forms" referrerpolicy="no-referrer" title="网页内容"></iframe>
          </div>
          <div class="browser-reader" hidden>
            <div class="reader-head">
              <div class="reader-meta"><span class="reader-source">阅读模式</span><span class="reader-dot"></span><span class="reader-host"></span></div>
              <h2 class="reader-title">正在加载页面…</h2>
              <div class="reader-url"></div>
            </div>
            <div class="reader-body"></div>
            <div class="reader-end"><span>${YOS.icon('book')}</span> 本文由阅读模式整理</div>
          </div>
          <div class="browser-page-error" hidden>
            <div class="page-error-orb">${YOS.icon('browser')}</div>
            <h2>无法打开此页面</h2>
            <p class="error-detail">网络或站点限制可能导致页面无法载入。</p>
            <div class="page-error-actions">
              <button class="btn btn-primary" data-error="retry">重试</button>
              <button class="btn btn-ghost" data-error="reader">使用阅读模式</button>
            </div>
          </div>
          <div class="browser-loading" hidden>
            <div class="browser-loader"><span></span><span></span><span></span></div>
            <p>正在加载…</p>
          </div>`;
        viewport.appendChild(page);
        tab.page = page;
        tab.home = page.querySelector('.browser-home');
        tab.frameWrap = page.querySelector('.browser-frame-wrap');
        tab.iframe = page.querySelector('.browser-frame');
        tab.reader = page.querySelector('.browser-reader');
        tab.loadingEl = page.querySelector('.browser-loading');
        tab.errorEl = page.querySelector('.browser-page-error');

        tab.iframe.addEventListener('load', () => {
          if (tab.mode !== 'page' || tab.closed) return;
          const stamp = ++tab.loadStamp;
          // A site that refuses framing leaves the iframe on about:blank.
          setTimeout(() => {
            if (tab.closed || tab.mode !== 'page' || tab.loadStamp !== stamp) return;
            tab.loading = false;
            updateLoading(tab);
            let blank = false;
            try {
              const doc = tab.iframe.contentDocument;
              blank = !!doc && doc.location.href === 'about:blank' && !(doc.body && doc.body.childElementCount);
            } catch (e) {
              blank = false;
            }
            if (blank) {
              tryProxyFrame(tab); // 先用本机代开试一次，仍不行才报错
            }
          }, 320);
        });

        tabs.push(tab);
        showTab(tab);
        if (url) navigate(tab, url, opts);
        else showHome(tab);
        return tab;
      }

      function updateTabsUI() {
        tabList.innerHTML = tabs.map((t) =>
          `<button class="browser-tab ${t === active ? 'is-active' : ''}" data-tab-id="${t.id}" title="${YOS.escapeHTML(t.title)}">
            <span class="tab-favicon">${t.mode === 'home' ? YOS.icon('home') : t.mode === 'reader' ? YOS.icon('book') : YOS.icon('browser')}</span>
            <span class="tab-title">${YOS.escapeHTML(t.title)}</span>
            <span class="tab-close" data-close-tab="${t.id}" title="关闭标签">${YOS.icon('close')}</span>
          </button>`).join('');
        body.querySelectorAll('.browser-tab').forEach((el) => {
          el.addEventListener('click', (e) => {
            if (e.target.closest('[data-close-tab]')) return;
            const tab = tabs.find((t) => t.id === el.dataset.tabId);
            if (tab) showTab(tab);
          });
        });
        body.querySelectorAll('[data-close-tab]').forEach((el) => {
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            closeTab(el.dataset.closeTab);
          });
        });
      }

      function updateChrome() {
        if (!active) return;
        const tab = active;
        address.value = tab.mode === 'home' ? '' : tab.displayUrl || tab.url;
        body.querySelector('[data-nav="back"]').disabled = tab.hIndex <= 0;
        body.querySelector('[data-nav="forward"]').disabled = tab.hIndex >= tab.history.length - 1;
        readerToggle.classList.toggle('is-active', tab.mode === 'reader');
        modeLabel.textContent = tab.mode === 'reader' ? '阅读模式' : tab.mode === 'home' ? '新标签页' : '页面模式';
        const isBookmarked = bookmarks.some((b) => b.url === tab.url);
        bookmarkBtn.classList.toggle('is-bookmarked', isBookmarked);
        body.querySelector('.browser-status-text').textContent = tab.mode === 'reader' ? '阅读模式 · 正文已提取' : tab.mode === 'home' ? '内嵌浏览 · 不跳转外部浏览器' : '内嵌浏览 · 页面在系统内打开';
        ctx.setTitle('浏览器', tab.title);
        updateTabsUI();
      }

      function updateLoading(tab) {
        if (!tab || tab.closed) return;
        tab.loadingEl.hidden = !tab.loading;
        tab.loadingEl.classList.toggle('is-visible', tab.loading);
        if (tab.loading) {
          tab.errorEl.hidden = true;
          tab.loadingEl.querySelector('p').textContent = tab.mode === 'reader' ? '正在提取正文…' : '正在加载…';
        }
      }

      function setPageMode(tab, mode) {
        tab.mode = mode;
        tab.home.hidden = mode !== 'home';
        tab.frameWrap.hidden = mode !== 'page';
        tab.reader.hidden = mode !== 'reader';
        tab.errorEl.hidden = true;
        updateLoading(tab);
      }

      function showHome(tab) {
        tab.url = '';
        tab.displayUrl = '';
        tab.title = '新标签页';
        tab.mode = 'home';
        tab.loading = false;
        tab.errorEl.hidden = true;
        setPageMode(tab, 'home');
        updateChrome();
      }

      function showTab(tab) {
        if (!tab || tab.closed) return;
        active = tab;
        tabs.forEach((t) => { t.page.classList.toggle('is-active', t === tab); });
        updateChrome();
        updateLoading(tab);
        setTimeout(() => address.blur(), 0);
      }

      function closeTab(id) {
        const idx = tabs.findIndex((t) => t.id === id);
        if (idx < 0) return;
        const tab = tabs[idx];
        tab.closed = true;
        tab.page.remove();
        tabs.splice(idx, 1);
        if (!tabs.length) {
          createTab();
          return;
        }
        if (active === tab) {
          showTab(tabs[Math.max(0, idx - 1)]);
        } else {
          updateTabsUI();
        }
      }

      function recordHistory(tab, url, reader) {
        tab.history = tab.history.slice(0, tab.hIndex + 1);
        tab.history.push({ url, reader: !!reader });
        tab.hIndex = tab.history.length - 1;
      }

      async function fetchReader(tab, url) {
        const my = ++fetchCounter;
        // 有本机代理（家庭 IP 出口，见 server.js）就走它；静态托管时退回公共代理
        const local = await hasLocalProxy();
        const proxies = local ? [
          { build: (u) => '/api/proxy?url=' + encodeURIComponent(u) }
        ] : [
          { build: (u) => 'https://api.allorigins.win/get?url=' + encodeURIComponent(u), json: true },
          { build: (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u) },
          { build: (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u) }
        ];
        let html = null;
        for (const proxy of proxies) {
          if (my !== fetchCounter || tab.closed) return;
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 11000);
          try {
            const res = await fetch(proxy.build(url), { signal: controller.signal });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            let text = await res.text();
            if (proxy.json) {
              try {
                const data = JSON.parse(text);
                text = typeof data.contents === 'string' ? data.contents : '';
              } catch (e) {
                text = '';
              }
            }
            if (text && text.length > 80) { html = text; break; }
          } catch (e) {
            /* try the next proxy */
          } finally {
            clearTimeout(timeout);
          }
        }
        if (my !== fetchCounter || tab.closed) return;
        if (!html) {
          tab.loading = false;
          updateLoading(tab);
          showError(tab, '阅读模式无法加载此站点。可以切换回页面模式，或稍后重试。');
          return;
        }
        // Some proxies may return plain text.
        let parsed;
        if (html.trim().startsWith('<')) {
          parsed = sanitizeReaderHTML(html, url);
        } else {
          parsed = { title: hostOf(url), html: '<pre class="reader-plain">' + YOS.escapeHTML(html.slice(0, 150000)) + '</pre>', text: html };
        }
        const title = (tab.searchQuery ? '搜索 · ' + tab.searchQuery : parsed.title || hostOf(url));
        tab.title = title.length > 42 ? title.slice(0, 42) + '…' : title;
        tab.reader.querySelector('.reader-title').textContent = title;
        tab.reader.querySelector('.reader-source').textContent = tab.searchQuery ? '搜索结果' : '阅读模式';
        tab.reader.querySelector('.reader-host').textContent = hostOf(url);
        tab.reader.querySelector('.reader-url').textContent = url;
        tab.reader.querySelector('.reader-body').innerHTML = parsed.html || '<p class="reader-empty">没有可显示的正文。</p>';
        bindReaderLinks(tab);
        tab.loading = false;
        updateLoading(tab);
        tab.reader.scrollTop = 0;
        updateChrome();
        updateTabsUI();
        history.push({ title: tab.title, url, ts: Date.now() });
        saveHistory();
      }

      function bindReaderLinks(tab) {
        const bodyEl = tab.reader.querySelector('.reader-body');
        bodyEl.querySelectorAll('a').forEach((a) => {
          a.addEventListener('click', (e) => {
            e.preventDefault();
            let href = a.getAttribute('href');
            if (!href) return;
            try {
              const u = new URL(href);
              if (u.searchParams.get('uddg')) href = u.searchParams.get('uddg');
            } catch (err) { /* noop */ }
            if (/^https?:/.test(href)) {
              navigate(tab, href, { reader: true });
            }
          });
        });
      }

      async function runSearch(tab, q) {
        const my = ++fetchCounter;
        q = String(q || '').trim();
        tab.searchQuery = q;
        tab.url = 'https://www.bing.com/search?q=' + encodeURIComponent(q);
        tab.displayUrl = q;
        const shortQ = q.length > 28 ? q.slice(0, 28) + '…' : q;
        tab.title = '搜索 · ' + shortQ;
        tab.loading = true;
        tab.errorEl.hidden = true;
        recordHistory(tab, tab.url, true);
        setPageMode(tab, 'reader');
        tab.reader.querySelector('.reader-title').textContent = '正在搜索…';
        tab.reader.querySelector('.reader-source').textContent = '搜索结果';
        tab.reader.querySelector('.reader-host').textContent = '家庭 IP 直连';
        tab.reader.querySelector('.reader-url').textContent = q;
        tab.reader.querySelector('.reader-body').innerHTML = '';
        updateChrome();
        updateLoading(tab);
        let data = null;
        if (await hasLocalProxy()) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000);
            const res = await fetch('/api/search?q=' + encodeURIComponent(q), { signal: controller.signal });
            clearTimeout(timeout);
            if (res.ok) {
              const j = await res.json();
              if (j && Array.isArray(j.results) && j.results.length) data = j;
            }
          } catch (e) { /* 退回旧通道 */ }
        }
        if (my !== fetchCounter || tab.closed) return;
        if (!data) {
          navigate(tab, 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(q), {
            reader: true, query: q, title: '搜索 · ' + shortQ, displayUrl: q, push: false
          });
          return;
        }
        const items = data.results.map((r) => `
          <a class="search-result" href="${YOS.escapeHTML(r.url)}">
            <h3>${YOS.escapeHTML(r.title)}</h3>
            ${r.snippet ? '<p>' + YOS.escapeHTML(r.snippet) + '</p>' : ''}
            <span class="sr-host">${YOS.escapeHTML(hostOf(r.url))}</span>
          </a>`).join('');
        tab.reader.querySelector('.reader-title').textContent = '搜索 · ' + shortQ;
        tab.reader.querySelector('.reader-host').textContent = '搜索引擎：' + (data.engine || '');
        tab.reader.querySelector('.reader-body').innerHTML = '<div class="search-results">' + items + '</div>';
        bindReaderLinks(tab);
        tab.loading = false;
        updateLoading(tab);
        tab.reader.scrollTop = 0;
        history.push({ title: tab.title, url: tab.url, ts: Date.now() });
        saveHistory();
        updateChrome();
        updateTabsUI();
      }

      async function tryProxyFrame(tab) {
        if (localProxy === null) await hasLocalProxy();
        if (!localProxy) {
          showError(tab, '此站点不允许被嵌入。可以尝试阅读模式，或换用其他站点。');
          return;
        }
        if (tab.proxyTried || !tab.url) {
          showError(tab, '此站点不允许被嵌入，且本机代开通道不可用。可以尝试阅读模式，或换用其他站点。');
          return;
        }
        tab.proxyTried = true;
        tab.loading = true;
        updateLoading(tab);
        tab.iframe.src = '/api/frame?url=' + encodeURIComponent(tab.url);
      }

      function navigate(tab, url, options) {
        const opts = options || {};
        const reader = !!opts.reader;
        tab.proxyTried = false;
        tab.url = url;
        tab.displayUrl = opts.displayUrl || url;
        tab.searchQuery = opts.query || '';
        tab.loading = true;
        tab.errorEl.hidden = true;
        if (opts.push !== false) recordHistory(tab, url, reader);
        if (!tab.title || opts.title) tab.title = opts.title || hostOf(url);
        else tab.title = opts.title || hostOf(url);
        setPageMode(tab, reader ? 'reader' : 'page');
        updateChrome();
        updateLoading(tab);
        if (reader) {
          tab.reader.querySelector('.reader-title').textContent = '正在加载页面…';
          tab.reader.querySelector('.reader-source').textContent = tab.searchQuery ? '搜索结果' : '阅读模式';
          tab.reader.querySelector('.reader-host').textContent = hostOf(url);
          tab.reader.querySelector('.reader-url').textContent = url;
          tab.reader.querySelector('.reader-body').innerHTML = '';
          fetchReader(tab, url);
        } else {
          tab.iframe.src = url;
          // Safety fallback: if the site silently refuses to render, surface it.
          setTimeout(() => {
            if (!tab.loading || tab.url !== url || tab.closed) return;
            tab.loading = false;
            updateLoading(tab);
            let blank = false;
            try {
              const doc = tab.iframe.contentDocument;
              blank = !!doc && doc.location.href === 'about:blank';
            } catch (e) {
              blank = false;
            }
            if (blank) tryProxyFrame(tab);
          }, 9000);
        }
      }

      function showError(tab, message) {
        tab.mode = 'error';
        tab.home.hidden = true;
        tab.frameWrap.hidden = true;
        tab.reader.hidden = true;
        tab.errorEl.hidden = false;
        tab.errorEl.querySelector('.error-detail').textContent = message || '网络或站点限制可能导致页面无法载入。';
        tab.loading = false;
        updateLoading(tab);
        updateChrome();
      }

      function submitInput(value) {
        if (!active) return;
        const raw = String(value || '').trim();
        if (!raw) return;
        const tab = active;
        if (isURL(raw)) {
          const url = normalizeURL(raw);
          if (url) navigate(tab, url, { reader: false });
        } else {
          runSearch(tab, raw.replace(/^\?/, ''));
        }
      }

      function toggleBookmark() {
        if (!active || !active.url) {
          YOS.toast('先打开一个页面，再收藏它', { icon: 'info' });
          return;
        }
        const idx = bookmarks.findIndex((b) => b.url === active.url);
        if (idx >= 0) {
          bookmarks.splice(idx, 1);
          YOS.toast('已取消收藏', { icon: 'star' });
        } else {
          let mark = hostOf(active.url).slice(0, 1).toUpperCase();
          bookmarks.unshift({ title: active.title || hostOf(active.url), url: active.url, mark, color: '#e7e4ff', icon: 'book' });
          YOS.toast('已添加到收藏夹', { icon: 'star' });
        }
        saveBookmarks();
        updateChrome();
        if (active.mode === 'home') active.home.outerHTML = homeTemplate();
      }

      function openMenu() {
        if (!menu.hidden) { menu.hidden = true; return; }
        const rect = body.querySelector('[data-nav="menu"]').getBoundingClientRect();
        const hostRect = body.querySelector('.browser-toolbar').getBoundingClientRect();
        menu.style.top = (rect.bottom - hostRect.top + 8) + 'px';
        menu.style.right = (hostRect.right - rect.right) + 'px';
        menu.innerHTML = `
          <button data-menu="new">${YOS.icon('plus')}<span>新建标签页</span><kbd>Ctrl T</kbd></button>
          <button data-menu="bookmark">${YOS.icon('star')}<span>${active && bookmarks.some((b) => b.url === active.url) ? '取消收藏' : '收藏当前页'}</span></button>
          <button data-menu="copy">${YOS.icon('link')}<span>复制链接</span></button>
          <div class="menu-sep"></div>
          <button data-menu="reader">${YOS.icon('book')}<span>使用阅读模式</span></button>
          <button data-menu="page">${YOS.icon('browser')}<span>使用页面模式</span></button>
          <div class="menu-sep"></div>
          <button data-menu="about">${YOS.icon('info')}<span>关于浏览器</span></button>`;
        menu.hidden = false;
      }

      function readerSwitch() {
        if (!active || active.mode === 'home') {
          YOS.toast('先打开一个页面，再切换到阅读模式', { icon: 'info' });
          return;
        }
        if (active.mode === 'reader') {
          navigate(active, active.url, { reader: false, push: false });
        } else if (active.url) {
          navigate(active, active.url, { reader: true, push: false });
        }
      }

      // ---- top-level events ----
      body.querySelector('.browser-newtab').addEventListener('click', () => createTab());
      body.querySelector('[data-nav="back"]').addEventListener('click', () => {
        if (!active || active.hIndex <= 0) return;
        active.hIndex--;
        const h = active.history[active.hIndex];
        if (h) navigate(active, h.url, { reader: h.reader, push: false });
      });
      body.querySelector('[data-nav="forward"]').addEventListener('click', () => {
        if (!active || active.hIndex >= active.history.length - 1) return;
        active.hIndex++;
        const h = active.history[active.hIndex];
        if (h) navigate(active, h.url, { reader: h.reader, push: false });
      });
      body.querySelector('[data-nav="reload"]').addEventListener('click', () => {
        if (!active) return;
        if (active.mode === 'home') { showHome(active); return; }
        if (active.url) navigate(active, active.url, { reader: active.mode === 'reader', push: false });
      });
      body.querySelector('[data-nav="home"]').addEventListener('click', () => { if (active) showHome(active); });
      body.querySelector('[data-nav="reader"]').addEventListener('click', readerSwitch);
      body.querySelector('[data-nav="menu"]').addEventListener('click', (e) => { e.stopPropagation(); openMenu(); });
      bookmarkBtn.addEventListener('click', toggleBookmark);

      body.querySelector('.browser-address-wrap').addEventListener('submit', (e) => {
        e.preventDefault();
        submitInput(address.value);
        address.blur();
      });
      address.addEventListener('focus', () => address.select());
      address.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          address.value = active && active.mode !== 'home' ? (active.displayUrl || active.url) : '';
          address.blur();
        }
      });

      viewport.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-search]');
        if (chip) {
          submitInput(chip.dataset.search);
          return;
        }
        const open = e.target.closest('[data-open-url]');
        if (open) {
          if (!active) return;
          navigate(active, open.dataset.openUrl, { reader: open.dataset.reader === 'true' });
          return;
        }
        const err = e.target.closest('[data-error]');
        if (err && active) {
          if (err.dataset.error === 'retry') {
            navigate(active, active.url, { reader: active.mode === 'reader', push: false });
          } else {
            navigate(active, active.url, { reader: true, push: false });
          }
        }
      });

      viewport.addEventListener('submit', (e) => {
        const form = e.target.closest('.home-search');
        if (!form) return;
        e.preventDefault();
        const input = form.querySelector('input');
        submitInput(input.value);
      });

      document.addEventListener('click', (e) => {
        if (!menu.hidden && !e.target.closest('.browser-menu') && !e.target.closest('[data-nav="menu"]')) menu.hidden = true;
      });

      menu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-menu]');
        if (!btn) return;
        const action = btn.dataset.menu;
        menu.hidden = true;
        if (action === 'new') createTab();
        else if (action === 'bookmark') toggleBookmark();
        else if (action === 'copy' && active && active.url) YOS.copyText(active.displayUrl || active.url);
        else if (action === 'reader' && active && active.url) navigate(active, active.url, { reader: true, push: false });
        else if (action === 'page' && active && active.url) navigate(active, active.url, { reader: false, push: false });
        else if (action === 'about') {
          YOS.confirm({
            title: '关于浏览器',
            message: '<strong>欲海星辰 OS · 内置浏览器</strong><br><br>所有页面都在系统桌面内打开，不跳转外部浏览器。阅读模式通过只读代理提取网页正文；页面模式使用安全沙箱渲染站点。<br><br><span class="dialog-soft">版本 1.0.0</span>',
            confirmText: '知道了',
            cancelText: '关闭'
          });
        }
      });

      body.addEventListener('keydown', (e) => {
        const mod = e.ctrlKey || e.metaKey;
        if (mod && e.key.toLowerCase() === 't') { e.preventDefault(); createTab(); }
        if (mod && e.key.toLowerCase() === 'w') { e.preventDefault(); if (active) closeTab(active.id); }
        if (mod && e.key.toLowerCase() === 'l') { e.preventDefault(); address.focus(); }
        if (e.key === 'Escape' && !menu.hidden) menu.hidden = true;
      });

      createTab();

      return {
        openOptions(opts) {
          if (!opts) return;
          if (opts.url) {
            const tab = createTab();
            navigate(tab, opts.url, { reader: !!opts.reader });
          }
        },
        destroy() {
          tabs.forEach((t) => { t.closed = true; });
        }
      };
    }
  });
})();
