/* =========================================================
   欲海星辰 OS · Settings
   ========================================================= */
(function () {
  const YOS = window.YOS;

  const WALLPAPERS = [
    { id: 'bloom', name: 'Windows 聚焦', sub: 'Bloom' },
    { id: 'aurora', name: '极光', sub: 'Aurora' },
    { id: 'ocean', name: '海洋', sub: 'Ocean' },
    { id: 'ember', name: '日落', sub: 'Sunset' },
    { id: 'nebula', name: '星云', sub: 'Nebula' },
    { id: 'void', name: '深色', sub: 'Dark' }
  ];

  YOS.registerApp({
    id: 'settings',
    name: '设置',
    en: 'Settings',
    icon: 'settings',
    colors: ['#8a8a8a', '#4f4f4f'],
    category: '系统',
    description: '系统设置',
    width: 980,
    height: 690,
    minWidth: 700,
    minHeight: 480,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('settings-host');
      let section = 'appearance';

      body.innerHTML = `
        <div class="settings-shell">
          <aside class="settings-sidebar">
            <div class="settings-profile">
              <span class="settings-avatar">${YOS.logo(34)}</span>
              <div><strong>${YOS.escapeHTML(YOS.prefs.username)}</strong><small>本地管理员</small></div>
            </div>
            <nav class="settings-nav">
              <button data-section="appearance" class="is-active">${YOS.icon('palette')}<span>外观</span></button>
              <button data-section="desktop">${YOS.icon('grid')}<span>桌面</span></button>
              <button data-section="system">${YOS.icon('settings')}<span>系统</span></button>
              <button data-section="about">${YOS.icon('info')}<span>关于</span></button>
            </nav>
            <div class="settings-sidebar-foot">
              <div class="settings-mini-logo">${YOS.logo(24)}<span>YUSEASEEKER OS</span></div>
              <span>版本 1.0.0</span>
            </div>
          </aside>

          <main class="settings-main">
            <div class="settings-head">
              <div><span class="settings-overline">个性化</span><h1 class="settings-page-title">外观</h1></div>
              <button class="settings-lock-btn" title="锁定屏幕">${YOS.icon('lock')}<span>锁定</span></button>
            </div>
            <div class="settings-scroll"></div>
          </main>
        </div>`;

      const scroll = body.querySelector('.settings-scroll');
      const pageTitle = body.querySelector('.settings-page-title');
      const pageOverline = body.querySelector('.settings-overline');
      const OVERLINES = { appearance: '个性化', desktop: '个性化', system: '系统', about: '系统' };

      function toggleRow(title, desc, key, icon) {
        const on = !!YOS.prefs[key];
        return `<div class="setting-row">
          <div class="setting-row-icon">${YOS.icon(icon || 'sparkle')}</div>
          <div class="setting-row-text"><strong>${title}</strong><span>${desc}</span></div>
          <button class="switch ${on ? 'is-on' : ''}" data-toggle="${key}" role="switch" aria-checked="${on}"><span></span></button>
        </div>`;
      }

      function renderAppearance() {
        pageTitle.textContent = '外观';
        scroll.innerHTML = `
          <section class="settings-section">
            <div class="settings-section-head"><h2>背景</h2><span>为桌面选择一张背景图片</span></div>
            <div class="wallpaper-grid">
              ${WALLPAPERS.map((w) => `<button class="wallpaper-card ${YOS.prefs.wallpaper === w.id ? 'is-active' : ''}" data-wallpaper="${w.id}">
                <span class="wallpaper-preview wp-${w.id}"><span class="wp-shine"></span><span class="wp-stars"></span></span>
                <span class="wallpaper-info"><strong>${w.name}</strong><small>${w.sub}</small></span>
                <span class="wallpaper-check">${YOS.icon('check')}</span>
              </button>`).join('')}
            </div>
          </section>

          <section class="settings-section">
            <div class="settings-section-head"><h2>颜色</h2><span>选择你的强调色</span></div>
            <div class="accent-grid">
              ${Object.entries(YOS.ACCENTS).map(([id, a]) => `<button class="accent-choice ${YOS.prefs.accent === id ? 'is-active' : ''}" data-accent="${id}">
                <span class="accent-orb" style="--a:${a.a};--b:${a.b}"></span>
                <span>${a.name}</span>
                <span class="accent-check">${YOS.icon('check')}</span>
              </button>`).join('')}
            </div>
          </section>

          <section class="settings-section settings-rows">
            <div class="settings-section-head"><h2>效果</h2><span>调整系统显示效果</span></div>
            ${toggleRow('显示动画', '在壁纸与界面上播放过渡动画', 'stars', 'sparkle')}
            ${toggleRow('透明效果', '为窗口与面板启用模糊效果', 'glass', 'bloom')}
            ${toggleRow('24 小时制', '以 24 小时格式显示系统时间', 'clock24', 'clock')}
          </section>`;
        bindCommon();
      }

      function renderDesktop() {
        pageTitle.textContent = '桌面';
        scroll.innerHTML = `
          <section class="settings-section">
            <div class="settings-section-head"><h2>用户信息</h2><span>设置你的显示名称</span></div>
            <div class="identity-card">
              <span class="identity-avatar">${YOS.logo(48)}</span>
              <div class="identity-info">
                <label>显示名称</label>
                <input class="settings-name-input" value="${YOS.escapeHTML(YOS.prefs.username)}" maxlength="20" spellcheck="false">
                <span class="identity-hint">这个名称会显示在开始菜单、锁屏和文件应用中。</span>
              </div>
              <span class="identity-badge">本地账户</span>
            </div>
          </section>
          <section class="settings-section settings-rows">
            <div class="settings-section-head"><h2>启动</h2><span>启动与交互选项</span></div>
            ${toggleRow('显示开机动画', '启动时显示系统加载画面', 'boot', 'play')}
            ${toggleRow('显示任务栏提示', '悬停应用时显示名称提示', 'dockHint', 'info')}
          </section>
          <section class="settings-section">
            <div class="settings-section-head"><h2>显示</h2><span>当前显示设备信息</span></div>
            <div class="screen-card">
              <div class="screen-visual"><span class="screen-inner">${YOS.logo(30)}<small>YUSEASEEKER</small></span></div>
              <div class="screen-info">
                <strong>主显示器</strong>
                <span class="screen-res">${window.screen.width} × ${window.screen.height}</span>
                <span>颜色配置 · sRGB</span>
              </div>
              <button class="btn btn-ghost" data-screen-info>显示详情</button>
            </div>
          </section>
          <section class="settings-section settings-rows">
            <div class="settings-section-head"><h2>锁屏</h2><span>暂时离开时保护你的桌面</span></div>
            <div class="setting-row">
              <div class="setting-row-icon">${YOS.icon('lock')}</div>
              <div class="setting-row-text"><strong>锁定屏幕</strong><span>隐藏所有窗口并显示锁屏界面</span></div>
              <button class="btn btn-ghost" data-lock>立即锁定</button>
            </div>
          </section>`;
        bindCommon();
        const nameInput = scroll.querySelector('.settings-name-input');
        nameInput.addEventListener('input', () => {
          YOS.savePrefs({ username: nameInput.value.trim() || 'Administrator' });
          body.querySelector('.settings-profile strong').textContent = YOS.prefs.username;
        });
        scroll.querySelector('[data-screen-info]').addEventListener('click', () => {
          YOS.confirm({
            title: '显示信息',
            message: `分辨率：<strong>${window.screen.width} × ${window.screen.height}</strong><br>可视区域：<strong>${window.innerWidth} × ${window.innerHeight}</strong><br>像素比：<strong>${window.devicePixelRatio}</strong><br>色彩深度：<strong>${window.screen.colorDepth} bit</strong><br><br><span class="dialog-soft">主显示器 · 自适应渲染</span>`,
            confirmText: '知道了', cancelText: '关闭'
          });
        });
        scroll.querySelector('[data-lock]').addEventListener('click', () => {
          if (YOS.lockScreen) YOS.lockScreen();
        });
      }

      function renderSystem() {
        pageTitle.textContent = '系统';
        const stats = YOS.fs.stats();
        scroll.innerHTML = `
          <section class="settings-section">
            <div class="settings-section-head"><h2>系统信息</h2><span>系统运行概况</span></div>
            <div class="system-stats">
              <div class="stat-tile"><span class="stat-icon">${YOS.icon('cloud')}</span><strong>${stats.count}</strong><span>文件</span></div>
              <div class="stat-tile"><span class="stat-icon">${YOS.icon('table')}</span><strong>${YOS.formatBytes(stats.bytes)}</strong><span>本地数据</span></div>
              <div class="stat-tile"><span class="stat-icon">${YOS.icon('focus')}</span><strong>${YOS.formatTime(new Date())}</strong><span>系统时间</span></div>
            </div>
          </section>
          <section class="settings-section">
            <div class="settings-section-head"><h2>时间和语言</h2><span>日期、时间与区域设置</span></div>
            <div class="settings-list">
              <div class="settings-list-row"><span>时区</span><strong>${Intl.DateTimeFormat().resolvedOptions().timeZone || '本地时区'}</strong></div>
              <div class="settings-list-row"><span>日期格式</span><strong>${YOS.formatDate(new Date())}</strong></div>
              <div class="settings-list-row"><span>界面语言</span><strong>简体中文</strong></div>
            </div>
          </section>
          <section class="settings-section">
            <div class="settings-section-head"><h2>存储</h2><span>数据保存在本机浏览器中</span></div>
            <div class="settings-list">
              <div class="settings-list-row"><span>文档、表格、演示</span><strong>${stats.count} 个 · ${YOS.formatBytes(stats.bytes)}</strong></div>
              <div class="settings-list-row"><span>存储位置</span><strong>浏览器本地存储</strong></div>
              <div class="settings-list-row"><span>同步状态</span><strong class="soft-green">已保存到本机</strong></div>
            </div>
            <div class="danger-zone">
              <div><strong>重置此系统</strong><span>删除所有文件、便笺和设置，恢复初始状态。</span></div>
              <button class="btn btn-danger" data-reset>重置</button>
            </div>
          </section>`;
        scroll.querySelector('[data-reset]').addEventListener('click', async () => {
          const ok = await YOS.confirm({ title: '重置系统？', message: '所有文档、表格、演示、便笺、书签和设置都将被删除。此操作无法撤销。', confirmText: '重置', cancelText: '取消', tone: 'danger' });
          if (!ok) return;
          try {
            Object.keys(localStorage).filter((k) => k.startsWith('yos.')).forEach((k) => localStorage.removeItem(k));
          } catch (e) { /* noop */ }
          location.reload();
        });
      }

      function renderAbout() {
        pageTitle.textContent = '关于';
        const ua = navigator.userAgent;
        const browser = /Edg\//.test(ua) ? 'Microsoft Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '现代浏览器';
        scroll.innerHTML = `
          <section class="about-hero">
            <div class="about-orbit">
              <div class="about-logo">${YOS.logo(70)}</div>
              <div class="about-orbit-ring r1"></div>
              <div class="about-orbit-ring r2"></div>
              <div class="about-orbit-star"></div>
            </div>
            <span class="about-overline">YUSEASEEKER OPERATING SYSTEM</span>
            <h2>欲海星辰 OS</h2>
            <p>一个在浏览器中运行的桌面系统，包含办公应用与内置浏览器。</p>
            <span class="about-version">版本 1.0.0 · Build 2026.12</span>
          </section>
          <section class="settings-section">
            <div class="about-grid">
              <div class="about-item"><span>系统版本</span><strong>1.0.0</strong></div>
              <div class="about-item"><span>桌面环境</span><strong>YOS Shell</strong></div>
              <div class="about-item"><span>浏览器引擎</span><strong>${browser}</strong></div>
              <div class="about-item"><span>设备平台</span><strong>${YOS.escapeHTML(navigator.platform || 'Web')}</strong></div>
              <div class="about-item"><span>发布者</span><strong>欲海星辰</strong></div>
              <div class="about-item"><span>版本类型</span><strong>正式版</strong></div>
            </div>
            <div class="about-actions">
              <button class="btn btn-primary" data-check-update>${YOS.icon('refresh')} 检查更新</button>
              <button class="btn btn-ghost" data-about-files>${YOS.icon('folderOpen')} 打开文件</button>
            </div>
          </section>
          <section class="about-footer">
            <span>${YOS.icon('shield')} 所有数据保存在本机</span>
            <span>© 2026 欲海星辰 OS</span>
          </section>`;
        scroll.querySelector('[data-check-update]').addEventListener('click', () => {
          YOS.toast('已是最新版本 · 1.0.0', { icon: 'check' });
        });
        scroll.querySelector('[data-about-files]').addEventListener('click', () => YOS.wm.open('files'));
        bindCommon();
      }

      function bindCommon() {
        scroll.querySelectorAll('[data-toggle]').forEach((sw) => {
          sw.addEventListener('click', () => {
            const key = sw.dataset.toggle;
            const next = !YOS.prefs[key];
            YOS.savePrefs({ [key]: next });
            sw.classList.toggle('is-on', next);
            sw.setAttribute('aria-checked', String(next));
            YOS.applyPreferences();
          });
        });
        scroll.querySelectorAll('[data-wallpaper]').forEach((card) => {
          card.addEventListener('click', () => {
            YOS.savePrefs({ wallpaper: card.dataset.wallpaper });
            YOS.applyPreferences();
            scroll.querySelectorAll('[data-wallpaper]').forEach((c) => c.classList.toggle('is-active', c === card));
            YOS.toast('桌面已换上「' + WALLPAPERS.find((w) => w.id === card.dataset.wallpaper).name + '」', { icon: 'palette' });
          });
        });
        scroll.querySelectorAll('[data-accent]').forEach((btn) => {
          btn.addEventListener('click', () => {
            YOS.savePrefs({ accent: btn.dataset.accent });
            YOS.applyPreferences();
            scroll.querySelectorAll('[data-accent]').forEach((b) => b.classList.toggle('is-active', b === btn));
          });
        });
      }

      function showSection(next) {
        section = next;
        body.querySelectorAll('.settings-nav button').forEach((b) => b.classList.toggle('is-active', b.dataset.section === section));
        pageOverline.textContent = OVERLINES[section] || '系统';
        body.querySelector('.settings-scroll').scrollTop = 0;
        if (section === 'appearance') renderAppearance();
        else if (section === 'desktop') renderDesktop();
        else if (section === 'system') renderSystem();
        else renderAbout();
      }

      body.querySelectorAll('.settings-nav button').forEach((btn) => {
        btn.addEventListener('click', () => showSection(btn.dataset.section));
      });

      body.querySelector('.settings-lock-btn').addEventListener('click', () => {
        if (YOS.lockScreen) YOS.lockScreen();
      });

      renderAppearance();
      ctx.setTitle('设置', '');
      return {
        openOptions(opts) {
          if (opts && opts.section) showSection(opts.section);
        }
      };
    }
  });
})();
