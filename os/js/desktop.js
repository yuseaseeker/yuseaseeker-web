/* =========================================================
   欲海星辰 OS · Windows 11 style desktop shell
   Taskbar, Start, flyouts, search, context menus.
   ========================================================= */
(function () {
  const YOS = window.YOS;

  const DEFAULT_PINNED = ['files', 'browser', 'writer', 'sheets', 'slides', 'notes', 'settings'];
  const DESKTOP_APPS = ['files', 'browser', 'writer', 'sheets', 'slides', 'notes', 'calculator'];
  const APP_META = {
    files: { name: '文件资源管理器', en: 'File Explorer', colors: ['#f7c948', '#c99a12'], description: '浏览文档与文件' },
    browser: { name: '浏览器', en: 'Browser', colors: ['#2b7de9', '#0b4f9e'], description: '在系统内浏览网页' },
    writer: { name: '文档', en: 'Document', colors: ['#2b7de9', '#154f9c'], description: '撰写文本文档' },
    sheets: { name: '表格', en: 'Spreadsheet', colors: ['#1f9e63', '#116b44'], description: '处理数据与表格' },
    slides: { name: '演示', en: 'Presentation', colors: ['#d9592b', '#9c3a15'], description: '制作幻灯片' },
    notes: { name: '便笺', en: 'Notepad', colors: ['#e8c547', '#b8901a'], description: '随手记录' },
    calendar: { name: '日历', en: 'Calendar', colors: ['#3a7bd5', '#1d4f92'], description: '查看日程安排' },
    calculator: { name: '计算器', en: 'Calculator', colors: ['#6d6d6d', '#3a3a3a'], description: '快速计算' },
    terminal: { name: '终端', en: 'Terminal', colors: ['#3d3d3d', '#171717'], description: '命令行' },
    settings: { name: '设置', en: 'Settings', colors: ['#8a8a8a', '#4f4f4f'], description: '系统设置' }
  };

  let startOpen = false;
  let quickOpen = false;
  let notifOpen = false;
  let searchOpen = false;
  let lockOpen = false;
  let bootDone = false;
  let searchResults = [];
  let searchIndex = 0;
  let altState = null;
  let altHideTimer = null;
  let ncalMonth = new Date();
  let notifications = [];

  const $ = (id) => document.getElementById(id);
  const initial = (name) => (name || 'A').trim().slice(0, 1).toUpperCase();
  const pad = (n) => String(n).padStart(2, '0');
  const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  /* ---------- app metadata ---------- */
  function applyAppMeta() {
    YOS.apps.forEach((app) => {
      const meta = APP_META[app.id];
      if (!meta) return;
      app.name = meta.name;
      app.en = meta.en;
      app.colors = meta.colors;
      app.description = meta.description;
    });
  }

  function appStyle(app) {
    const c = (app && app.colors) || ['#2b7de9', '#123f7a'];
    return '--ai-a:' + c[0] + ';--ai-b:' + c[1];
  }

  function appIconHTML(app, cls) {
    return '<span class="' + (cls || 'app-ic') + '" style="' + appStyle(app) + '">' + YOS.icon(app.icon) + '</span>';
  }

  function pinnedList() {
    const list = Array.isArray(YOS.prefs.pinned) ? YOS.prefs.pinned.filter((id) => YOS.getApp(id)) : DEFAULT_PINNED.slice();
    return list;
  }

  function setPinned(list) {
    YOS.savePrefs({ pinned: list });
    buildTaskbar();
  }

  /* ---------- icons ---------- */
  function setIcons() {
    $('start-logo').innerHTML = YOS.logo(22);
    $('taskbar-search').querySelector('.tb-search-icon').innerHTML = YOS.icon('search');
    $('task-view').innerHTML = YOS.icon('taskView');
    $('tray-wifi').innerHTML = YOS.icon('wifi');
    $('tray-volume').innerHTML = YOS.icon('volume');
    $('tray-battery').innerHTML = YOS.icon('battery') + '<span>86%</span>';
    $('tray-bell').innerHTML = YOS.icon('bell');
    $('show-desktop').innerHTML = '';
    $('search-overlay').querySelector('.search-panel-icon').innerHTML = YOS.icon('search');
    $('start-menu').querySelector('.start-search-icon').innerHTML = YOS.icon('search');
    $('start-all-btn').querySelector('span').innerHTML = YOS.icon('chevronRight');
    $('start-more').querySelector('span').innerHTML = YOS.icon('chevronRight');
    $('start-power').innerHTML = YOS.icon('power');
    $('qs-settings').innerHTML = YOS.icon('settings');
    const qsIcons = {
      wifi: 'wifi',
      bluetooth: 'bluetooth',
      airplane: 'plane',
      save: 'battery',
      night: 'moon',
      focus: 'focus'
    };
    document.querySelectorAll('.qs-tile[data-quick]').forEach((tile) => {
      const ic = tile.querySelector('.qs-ic');
      if (ic) ic.innerHTML = YOS.icon(qsIcons[tile.dataset.quick] || 'sparkle');
    });
    document.querySelectorAll('.qs-slider-ic').forEach((el) => {
      el.innerHTML = YOS.icon(el.dataset.icon === 'volume' ? 'volume' : 'sun');
    });
    const qb = document.querySelector('.qs-battery-ic');
    if (qb) qb.innerHTML = YOS.icon('battery');
    $('lock-avatar').textContent = initial(YOS.prefs.username);
  }

  /* ---------- taskbar ---------- */
  function buildTaskbar() {
    const wrap = $('taskbar-apps');
    const running = Array.from(new Set(YOS.wm.windows.filter((w) => !w.closed).map((w) => w.appId)));
    const pinned = pinnedList();
    const ids = pinned.concat(running.filter((id) => !pinned.includes(id) && YOS.getApp(id)));

    wrap.innerHTML = ids.map((id) => {
      const app = YOS.getApp(id);
      if (!app) return '';
      const wins = YOS.wm.windows.filter((w) => w.appId === id && !w.closed);
      const activeWin = wins.find((w) => w.id === YOS.wm.activeId);
      const focused = !!activeWin;
      const open = wins.length > 0;
      return '<button class="taskbar-app' + (open ? ' is-open' : '') + (focused ? ' is-focused' : '') + '" data-app="' + id + '" title="' + YOS.escapeHTML(app.name) + '">' +
        appIconHTML(app) + '<span class="run-dot"></span></button>';
    }).join('');

    wrap.querySelectorAll('[data-app]').forEach((btn) => {
      const appId = btn.dataset.app;
      btn.addEventListener('click', () => handleTaskbarClick(appId));
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        taskbarMenu(e, appId);
      });
    });
  }

  function handleTaskbarClick(appId) {
    const wins = YOS.wm.windows.filter((w) => w.appId === appId && !w.closed);
    if (!wins.length) {
      YOS.wm.open(appId);
      return;
    }
    const active = wins.find((w) => w.id === YOS.wm.activeId);
    if (active) {
      if (wins.length > 1) {
        // Cycle through the app's windows, like clicking a grouped taskbar button.
        const visible = wins.filter((w) => !w.minimized);
        const idx = visible.indexOf(active);
        if (idx >= 0 && visible.length > 1) {
          const next = visible[(idx + 1) % visible.length];
          if (next === visible[0] && active === visible[0]) {
            YOS.wm.minimize(active);
          } else {
            YOS.wm.activate(next);
          }
          return;
        }
      }
      YOS.wm.minimize(active);
    } else {
      const target = wins.filter((w) => !w.minimized).sort((a, b) => (parseInt(b.el.style.zIndex) || 0) - (parseInt(a.el.style.zIndex) || 0))[0] || wins[0];
      YOS.wm.activate(target);
    }
  }

  function taskbarMenu(e, appId) {
    const app = YOS.getApp(appId);
    const wins = YOS.wm.windows.filter((w) => w.appId === appId && !w.closed);
    const pinned = pinnedList().includes(appId);
    const items = [];
    if (wins.length) {
      wins.forEach((w, i) => {
        items.push({
          label: w.title + (w.minimized ? '（已最小化）' : ''),
          icon: app.icon,
          checked: w.id === YOS.wm.activeId,
          action: () => YOS.wm.activate(w)
        });
      });
    } else {
      items.push({ label: '打开', icon: app.icon, action: () => YOS.wm.open(appId) });
    }
    if (!app.singleton) items.push({ label: '打开新窗口', icon: 'plus', action: () => YOS.wm.open(appId) });
    items.push({ sep: true });
    items.push({
      label: pinned ? '从任务栏取消固定' : '固定到任务栏',
      icon: 'pin',
      action: () => {
        const list = pinnedList();
        setPinned(pinned ? list.filter((id) => id !== appId) : list.concat(appId));
      }
    });
    if (wins.length) {
      items.push({ sep: true });
      items.push({
        label: '关闭所有窗口',
        icon: 'close',
        danger: true,
        action: () => wins.forEach((w) => YOS.wm.close(w))
      });
    }
    YOS.contextMenu(e, items);
  }

  /* ---------- desktop icons ---------- */
  function buildDesktopIcons() {
    const wrap = $('desktop-icons');
    wrap.className = 'desktop-icons' + (YOS.prefs.iconSize === 'lg' ? ' size-lg' : YOS.prefs.iconSize === 'sm' ? ' size-sm' : '');
    wrap.innerHTML = DESKTOP_APPS.map((id) => {
      const app = YOS.getApp(id);
      if (!app) return '';
      return '<button class="desktop-icon" data-app="' + id + '" title="' + YOS.escapeHTML(app.name) + '">' +
        '<span class="desktop-icon-tile" style="' + appStyle(app) + '">' + YOS.icon(app.icon) + '</span>' +
        '<span class="desktop-icon-label">' + YOS.escapeHTML(app.name) + '</span></button>';
    }).join('');

    wrap.querySelectorAll('.desktop-icon').forEach((icon) => {
      icon.addEventListener('click', (e) => {
        e.stopPropagation();
        wrap.querySelectorAll('.desktop-icon').forEach((i) => i.classList.toggle('is-selected', i === icon));
      });
      icon.addEventListener('dblclick', () => YOS.wm.open(icon.dataset.app));
      icon.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') YOS.wm.open(icon.dataset.app);
      });
      icon.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        wrap.querySelectorAll('.desktop-icon').forEach((i) => i.classList.toggle('is-selected', i === icon));
        const app = YOS.getApp(icon.dataset.app);
        const pinned = pinnedList().includes(app.id);
        YOS.contextMenu(e, [
          { label: '打开', icon: app.icon, action: () => YOS.wm.open(app.id) },
          { label: '在新窗口中打开', icon: 'duplicate', action: () => YOS.wm.open(app.id) },
          { sep: true },
          {
            label: pinned ? '从任务栏取消固定' : '固定到任务栏',
            icon: 'pin',
            action: () => setPinned(pinned ? pinnedList().filter((id) => id !== app.id) : pinnedList().concat(app.id))
          },
          { label: '打开文件位置', icon: 'folderOpen', action: () => YOS.wm.open('files') },
          { sep: true },
          { label: '属性', icon: 'properties', action: () => YOS.toast(app.name + ' · ' + app.en + ' · 版本 1.0.0', { icon: 'properties' }) }
        ]);
      });
    });
  }

  function createFile(type) {
    const blank = type === 'sheets'
      ? { cells: {}, formats: {}, colWidths: {} }
      : type === 'slides'
        ? { slides: [{ layout: 'cover', theme: 'ocean', kicker: 'YUSEASEEKER OS', title: '未命名演示', subtitle: '单击编辑标题' }] }
        : '<p><br></p>';
    const name = type === 'sheets' ? '未命名表格' : type === 'slides' ? '未命名演示' : type === 'text' ? '未命名文本' : '未命名文档';
    const doc = YOS.fs.create(type, name, blank);
    YOS.fs.setLast(type, doc.id);
    YOS.openFile(doc);
    YOS.toast('已新建' + (type === 'sheets' ? '表格' : type === 'slides' ? '演示' : type === 'text' ? '文本文件' : '文档'), { icon: 'filePlus' });
  }

  function desktopMenu(e) {
    const wrap = $('desktop-icons');
    YOS.contextMenu(e, [
      {
        label: '查看',
        icon: 'display',
        submenu: [
          { label: '大图标', icon: 'grid', checked: YOS.prefs.iconSize === 'lg', action: () => { YOS.savePrefs({ iconSize: 'lg' }); buildDesktopIcons(); } },
          { label: '中图标', icon: 'grid', checked: !YOS.prefs.iconSize || YOS.prefs.iconSize === 'md', action: () => { YOS.savePrefs({ iconSize: 'md' }); buildDesktopIcons(); } },
          { label: '小图标', icon: 'list', checked: YOS.prefs.iconSize === 'sm', action: () => { YOS.savePrefs({ iconSize: 'sm' }); buildDesktopIcons(); } }
        ]
      },
      {
        label: '排序方式',
        icon: 'sort',
        submenu: [
          { label: '名称', icon: 'list', action: () => YOS.toast('已按名称排序', { icon: 'check' }) },
          { label: '类型', icon: 'list', action: () => YOS.toast('已按类型排序', { icon: 'check' }) },
          { label: '修改日期', icon: 'clock', action: () => YOS.toast('已按修改日期排序', { icon: 'check' }) }
        ]
      },
      { label: '刷新', icon: 'refresh', action: () => { buildDesktopIcons(); buildTaskbar(); YOS.toast('桌面已刷新', { icon: 'check' }); } },
      { sep: true },
      {
        label: '新建',
        icon: 'plus',
        submenu: [
          { label: '文档', icon: 'writer', action: () => createFile('writer') },
          { label: '表格', icon: 'sheets', action: () => createFile('sheets') },
          { label: '演示', icon: 'slides', action: () => createFile('slides') },
          { label: '文本文件 (TXT)', icon: 'notes', action: () => createFile('text') }
        ]
      },
      { sep: true },
      { label: '显示设置', icon: 'display', action: () => YOS.wm.open('settings') },
      { label: '个性化', icon: 'personalize', action: () => YOS.wm.open('settings') }
    ]);
    wrap.querySelectorAll('.desktop-icon').forEach((i) => i.classList.remove('is-selected'));
  }

  /* ---------- start menu ---------- */
  function buildStart() {
    renderStart('');
    $('start-input').addEventListener('input', (e) => renderStart(e.target.value.trim()));
    $('start-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = $('start-menu').querySelector('.start-app, .start-rec');
        if (first) first.click();
      } else if (e.key === 'Escape') {
        closeStart();
      }
    });
    $('start-all-btn').addEventListener('click', () => {
      const grid = $('start-grid');
      grid.classList.toggle('is-list');
      $('start-all-btn').innerHTML = grid.classList.contains('is-list')
        ? YOS.icon('chevronLeft') + '<span>返回</span>'
        : '所有应用 <span>' + YOS.icon('chevronRight') + '</span>';
    });
    $('start-more').addEventListener('click', () => { closeStart(); YOS.wm.open('files'); });
    $('start-user').addEventListener('click', () => { closeStart(); YOS.wm.open('settings'); });
    $('start-power').addEventListener('click', (e) => {
      e.stopPropagation();
      YOS.contextMenu(e, [
        { label: '锁定', icon: 'lock', action: () => lockScreen() },
        { label: '睡眠', icon: 'moon', action: () => lockScreen() },
        { label: '重新启动', icon: 'refresh', action: () => location.reload() },
        { label: '关机', icon: 'power', action: () => { closeStart(); lockScreen(); } }
      ]);
    });
    $('start-menu').addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function appItemHTML(app, listMode) {
    return '<button class="start-app" data-app="' + app.id + '" title="' + YOS.escapeHTML(app.name) + '">' +
      '<span class="start-app-icon" style="' + appStyle(app) + '">' + YOS.icon(app.icon) + '</span>' +
      '<span class="start-app-name">' + YOS.escapeHTML(app.name) + '</span></button>';
  }

  function bindStartApps(root) {
    root.querySelectorAll('[data-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeStart();
        YOS.wm.open(btn.dataset.app);
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const app = YOS.getApp(btn.dataset.app);
        const pinned = pinnedList().includes(app.id);
        YOS.contextMenu(e, [
          { label: '打开', icon: app.icon, action: () => { closeStart(); YOS.wm.open(app.id); } },
          {
            label: pinned ? '从任务栏取消固定' : '固定到任务栏',
            icon: 'pin',
            action: () => setPinned(pinned ? pinnedList().filter((id) => id !== app.id) : pinnedList().concat(app.id))
          },
          { label: '打开文件位置', icon: 'folderOpen', action: () => { closeStart(); YOS.wm.open('files'); } }
        ]);
      });
    });
  }

  function renderStart(query) {
    const q = (query || '').toLowerCase();
    const grid = $('start-grid');
    const head = $('start-menu').querySelector('.start-head span');
    const recentHead = $('start-recent-head');
    const recommend = $('start-recommend');
    const allBtn = $('start-all-btn');
    grid.classList.remove('is-list');

    if (!q) {
      head.textContent = '已固定';
      allBtn.style.display = '';
      allBtn.innerHTML = '所有应用 <span>' + YOS.icon('chevronRight') + '</span>';
      recentHead.style.display = '';
      grid.innerHTML = YOS.apps.map((a) => appItemHTML(a)).join('');
      renderRecommend();
    } else {
      head.textContent = '应用';
      allBtn.style.display = 'none';
      recentHead.style.display = 'none';
      const apps = YOS.apps.filter((a) => a.name.toLowerCase().includes(q) || (a.en || '').toLowerCase().includes(q) || a.id.includes(q));
      grid.innerHTML = apps.length
        ? apps.map((a) => appItemHTML(a)).join('')
        : '<div class="start-empty">没有找到匹配的应用</div>';
      const docs = YOS.fs.all().filter((d) => d.name.toLowerCase().includes(q)).slice(0, 6);
      recommend.innerHTML = docs.map((doc) => recHTML(doc)).join('') || '';
    }
    bindStartApps(grid);
    bindStartApps(recommend);
    recommend.querySelectorAll('[data-file]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const doc = YOS.fs.get(btn.dataset.file);
        if (!doc) return;
        closeStart();
        YOS.openFile(doc);
      });
    });
  }

  function recHTML(doc) {
    const m = YOS.fileMeta(doc.type);
    return '<button class="start-rec" data-file="' + doc.id + '">' +
      '<span class="start-rec-icon" style="color:' + m.color + '">' + YOS.icon(m.icon) + '</span>' +
      '<span class="start-rec-copy"><strong>' + YOS.escapeHTML(doc.name) + '</strong>' +
      '<small>' + m.name + ' · ' + YOS.relativeTime(doc.updated) + '</small></span></button>';
  }

  function renderRecommend() {
    const docs = YOS.fs.all().sort((a, b) => b.updated - a.updated).slice(0, 4);
    $('start-recommend').innerHTML = docs.length
      ? docs.map((d) => recHTML(d)).join('')
      : '<div class="start-empty">最近没有打开过文件</div>';
  }

  function openStart() {
    closeSearch();
    closeQuick();
    closeNotif();
    startOpen = true;
    const el = $('start-menu');
    el.hidden = false;
    $('start-input').value = '';
    renderStart('');
    requestAnimationFrame(() => el.classList.add('is-open'));
    setTimeout(() => $('start-input').focus(), 120);
  }

  function closeStart() {
    if (!startOpen) return;
    startOpen = false;
    const el = $('start-menu');
    el.classList.remove('is-open');
    setTimeout(() => { if (!startOpen) el.hidden = true; }, 180);
  }

  function toggleStart() {
    if (startOpen) closeStart(); else openStart();
  }

  /* ---------- quick settings ---------- */
  function buildQuick() {
    $('quick-accents').innerHTML = Object.entries(YOS.ACCENTS).map(([id, a]) =>
      '<button class="qs-accent' + (YOS.prefs.accent === id ? ' is-active' : '') + '" data-accent="' + id + '" title="' + a.name + '" style="--a:' + a.a + ';--b:' + a.b + '"></button>'
    ).join('');

    $('quick-accents').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-accent]');
      if (!btn) return;
      YOS.savePrefs({ accent: btn.dataset.accent });
      YOS.applyPreferences();
      $('quick-accents').querySelectorAll('.qs-accent').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    document.querySelectorAll('.qs-tile[data-quick]').forEach((tile) => {
      tile.addEventListener('click', () => {
        const key = tile.dataset.quick;
        if (key === 'airplane') {
          const on = !tile.classList.contains('is-on');
          document.querySelectorAll('.qs-tile[data-quick="wifi"]').forEach((w) => w.classList.toggle('is-on', !on));
          setWifiUI(!on);
        }
        tile.classList.toggle('is-on');
        const on = tile.classList.contains('is-on');
        const small = tile.querySelector('small');
        if (key === 'wifi') {
          setWifiUI(on);
        } else if (key === 'bluetooth') {
          small.textContent = on ? '已开启' : '未连接';
        } else if (key === 'airplane') {
          small.textContent = on ? '已开启' : '关闭';
        } else if (key === 'save') {
          small.textContent = on ? '已开启' : '关闭';
        } else if (key === 'night') {
          small.textContent = on ? '已开启' : '关闭';
        } else if (key === 'focus') {
          small.textContent = on ? '优先' : '关闭';
        }
      });
    });

    const brightness = $('brightness-slider');
    const volume = $('volume-slider');
    brightness.addEventListener('input', () => {
      $('dim-overlay').style.opacity = String((100 - Number(brightness.value)) / 100 * 0.5);
    });
    volume.addEventListener('input', () => {
      $('tray-volume').title = '音量 ' + volume.value + '%';
    });
    $('qs-settings').addEventListener('click', () => { closeQuick(); YOS.wm.open('settings'); });
    $('tray-quick').addEventListener('click', (e) => { e.stopPropagation(); toggleQuick(); });
  }

  function setWifiUI(on) {
    const btn = $('tray-wifi');
    btn.innerHTML = YOS.icon(on ? 'wifi' : 'wifiOff');
    const tile = document.querySelector('.qs-tile[data-quick="wifi"]');
    if (tile) {
      tile.classList.toggle('is-on', on);
      const small = tile.querySelector('small');
      if (small) small.textContent = on ? 'YUSEASEEKER-5G' : '已断开';
    }
  }

  function openQuick() {
    closeStart();
    closeSearch();
    closeNotif();
    quickOpen = true;
    const el = $('quick-panel');
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-open'));
  }

  function closeQuick() {
    if (!quickOpen) return;
    quickOpen = false;
    const el = $('quick-panel');
    el.classList.remove('is-open');
    setTimeout(() => { if (!quickOpen) el.hidden = true; }, 160);
  }

  function toggleQuick() { if (quickOpen) closeQuick(); else openQuick(); }

  /* ---------- notifications & calendar ---------- */
  function seedNotifications() {
    notifications = [
      { id: 'n1', icon: 'info', title: '欢迎使用 欲海星辰 OS', body: '按 Win 键打开开始菜单，右键桌面可打开上下文菜单。', time: Date.now() - 60000, app: '系统' },
      { id: 'n2', icon: 'shield', title: 'Windows 安全中心', body: '设备已受到保护，未发现需要处理的问题。', time: Date.now() - 1000 * 60 * 25, app: '安全中心' }
    ];
  }

  function renderNotifications() {
    const list = $('notif-list');
    list.innerHTML = notifications.length ? notifications.map((n) =>
      '<button class="notif-item" data-notif="' + n.id + '">' +
        '<span class="notif-item-icon">' + YOS.icon(n.icon) + '</span>' +
        '<span class="notif-item-copy"><strong>' + YOS.escapeHTML(n.title) + '</strong>' +
        '<span>' + YOS.escapeHTML(n.body) + '</span>' +
        '<small>' + n.app + ' · ' + YOS.relativeTime(n.time) + '</small></span></button>'
    ).join('') : '<div class="notif-empty">没有新通知</div>';
  }

  function renderCalendar() {
    const y = ncalMonth.getFullYear();
    const m = ncalMonth.getMonth();
    $('ncal-title').textContent = y + '年' + (m + 1) + '月';
    const first = new Date(y, m, 1);
    let startIdx = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const prevDays = new Date(y, m, 0).getDate();
    const today = new Date();
    const events = YOS.storage.get('yos.calendar.events.v1', []) || [];
    const eventDates = new Set(events.map((ev) => ev.date));
    let html = '';
    for (let i = 0; i < 42; i++) {
      const dayNum = i - startIdx + 1;
      let cls = 'ncal-cell';
      let label = '';
      let muted = false;
      let dateStr = '';
      if (dayNum < 1) {
        label = prevDays + dayNum;
        muted = true;
        cls += ' is-muted';
      } else if (dayNum > daysInMonth) {
        label = dayNum - daysInMonth;
        muted = true;
        cls += ' is-muted';
      } else {
        label = dayNum;
        dateStr = y + '-' + pad(m + 1) + '-' + pad(dayNum);
        if (dayNum === today.getDate() && m === today.getMonth() && y === today.getFullYear()) cls += ' is-today';
        if (eventDates.has(dateStr)) cls += ' has-dot';
      }
      html += '<div class="' + cls + '">' + label + '</div>';
      if (i === 34 && dayNum >= daysInMonth) break;
    }
    $('ncal-grid').innerHTML = html;
  }

  function buildNotifications() {
    seedNotifications();
    renderNotifications();
    renderCalendar();
    $('notif-clear').addEventListener('click', () => { notifications = []; renderNotifications(); });
    $('ncal-prev').addEventListener('click', () => { ncalMonth = new Date(ncalMonth.getFullYear(), ncalMonth.getMonth() - 1, 1); renderCalendar(); });
    $('ncal-next').addEventListener('click', () => { ncalMonth = new Date(ncalMonth.getFullYear(), ncalMonth.getMonth() + 1, 1); renderCalendar(); });
    $('notif-expand').addEventListener('click', () => { closeNotif(); YOS.wm.open('calendar'); });
    $('notif-list').addEventListener('click', (e) => {
      const item = e.target.closest('[data-notif]');
      if (!item) return;
      notifications = notifications.filter((n) => n.id !== item.dataset.notif);
      renderNotifications();
    });
    $('tray-clock').addEventListener('click', (e) => { e.stopPropagation(); toggleNotif(); });
    $('tray-bell').addEventListener('click', (e) => { e.stopPropagation(); toggleNotif(); });
  }

  function openNotif() {
    closeStart();
    closeQuick();
    closeSearch();
    notifOpen = true;
    renderNotifications();
    renderCalendar();
    const el = $('notif-panel');
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-open'));
  }

  function closeNotif() {
    if (!notifOpen) return;
    notifOpen = false;
    const el = $('notif-panel');
    el.classList.remove('is-open');
    setTimeout(() => { if (!notifOpen) el.hidden = true; }, 160);
  }

  function toggleNotif() { if (notifOpen) closeNotif(); else openNotif(); }

  /* ---------- search ---------- */
  function buildSearch() {
    const input = $('search-input');
    input.addEventListener('input', () => renderSearch(input.value.trim()));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSearch(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveSearch(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); activateSearch(); }
      else if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    });
    $('search-overlay').querySelector('.search-scrim').addEventListener('click', closeSearch);
    $('search-results').addEventListener('click', (e) => {
      const item = e.target.closest('[data-result-index]');
      if (!item) return;
      searchIndex = parseInt(item.dataset.resultIndex, 10);
      activateSearch();
    });
    $('search-results').addEventListener('pointerover', (e) => {
      const item = e.target.closest('[data-result-index]');
      if (!item) return;
      searchIndex = parseInt(item.dataset.resultIndex, 10);
      paintSearchSelection();
    });
    $('taskbar-search').addEventListener('click', () => openSearch());
    renderSearch('');
  }

  function renderSearch(raw) {
    const q = raw.toLowerCase();
    let apps = YOS.apps.filter((a) => !q || a.name.toLowerCase().includes(q) || (a.en || '').toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q) || a.id.includes(q));
    let docs = YOS.fs.all().filter((d) => !q || d.name.toLowerCase().includes(q) || (typeof d.content === 'string' ? d.content.toLowerCase().includes(q) : false));
    if (!q) {
      docs = YOS.fs.all().sort((a, b) => b.updated - a.updated).slice(0, 4);
      apps = apps.slice(0, 6);
    } else {
      apps = apps.slice(0, 5);
      docs = docs.slice(0, 5);
    }
    searchResults = [];
    apps.forEach((a) => searchResults.push({ kind: 'app', id: a.id, label: a.name, sub: a.en + ' · ' + a.description, app: a }));
    docs.forEach((d) => {
      const m = YOS.fileMeta(d.type);
      searchResults.push({ kind: 'file', id: d.id, label: d.name, sub: m.name + ' · ' + YOS.relativeTime(d.updated), doc: d, meta: m });
    });
    if (raw) searchResults.push({ kind: 'web', id: raw, label: '在浏览器中搜索 “' + raw + '”', sub: '使用系统内置浏览器打开' });
    searchIndex = 0;

    if (!searchResults.length) {
      $('search-results').innerHTML = '<div class="search-empty">' + YOS.icon('search') + '<strong>没有找到结果</strong><span>请检查拼写并重试。</span></div>';
      return;
    }

    let html = '';
    if (apps.length) {
      html += '<div class="search-group-label">应用</div>' + apps.map((a) => {
        const idx = searchResults.findIndex((r) => r.kind === 'app' && r.id === a.id);
        return '<button class="search-result' + (idx === 0 ? ' is-active' : '') + '" data-result-index="' + idx + '">' +
          '<span class="search-result-icon app" style="' + appStyle(a) + '">' + YOS.icon(a.icon) + '</span>' +
          '<span class="search-result-copy"><strong>' + YOS.escapeHTML(a.name) + '</strong><small>' + YOS.escapeHTML(a.en + ' · ' + (a.description || '')) + '</small></span>' +
          '<span class="search-result-enter">' + YOS.icon('arrowRight') + '</span></button>';
      }).join('');
    }
    if (docs.length) {
      html += '<div class="search-group-label">文档</div>' + docs.map((d) => {
        const m = YOS.fileMeta(d.type);
        const idx = searchResults.findIndex((r) => r.kind === 'file' && r.id === d.id);
        return '<button class="search-result" data-result-index="' + idx + '">' +
          '<span class="search-result-icon file">' + YOS.icon(m.icon) + '</span>' +
          '<span class="search-result-copy"><strong>' + YOS.escapeHTML(d.name) + '</strong><small>' + m.name + ' · ' + YOS.relativeTime(d.updated) + '</small></span>' +
          '<span class="search-result-enter">' + YOS.icon('arrowRight') + '</span></button>';
      }).join('');
    }
    if (raw) {
      const idx = searchResults.findIndex((r) => r.kind === 'web');
      html += '<div class="search-group-label">网页</div>' +
        '<button class="search-result" data-result-index="' + idx + '">' +
        '<span class="search-result-icon">' + YOS.icon('browser') + '</span>' +
        '<span class="search-result-copy"><strong>在浏览器中搜索 “' + YOS.escapeHTML(raw) + '”</strong><small>结果将在系统内置浏览器中打开</small></span>' +
        '<span class="search-result-enter">' + YOS.icon('arrowRight') + '</span></button>';
    }
    $('search-results').innerHTML = html;
    paintSearchSelection();
  }

  function paintSearchSelection() {
    document.querySelectorAll('#search-results [data-result-index]').forEach((el) => {
      const active = parseInt(el.dataset.resultIndex, 10) === searchIndex;
      el.classList.toggle('is-active', active);
      if (active && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function moveSearch(dir) {
    if (!searchResults.length) return;
    searchIndex = (searchIndex + dir + searchResults.length) % searchResults.length;
    paintSearchSelection();
  }

  function activateSearch() {
    const r = searchResults[searchIndex];
    if (!r) return;
    if (r.kind === 'app') {
      closeSearch();
      YOS.wm.open(r.id);
    } else if (r.kind === 'file') {
      closeSearch();
      YOS.openFile(r.doc);
    } else if (r.kind === 'web') {
      closeSearch();
      const win = YOS.wm.open('browser');
      if (win && win.api && win.api.openOptions) {
        win.api.openOptions({ url: 'https://html.duckduckgo.com/html/?q=' + encodeURIComponent(r.id), reader: true });
      }
    }
  }

  function openSearch(prefill) {
    closeStart();
    closeQuick();
    closeNotif();
    searchOpen = true;
    const overlay = $('search-overlay');
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    const input = $('search-input');
    input.value = prefill || '';
    renderSearch(input.value.trim());
    setTimeout(() => { input.focus(); input.select(); }, 60);
  }

  function closeSearch() {
    if (!searchOpen) return;
    searchOpen = false;
    const overlay = $('search-overlay');
    overlay.classList.remove('is-open');
    setTimeout(() => { if (!searchOpen) overlay.hidden = true; }, 150);
  }

  function closePanels() {
    closeStart();
    closeQuick();
    closeNotif();
    closeSearch();
  }

  /* ---------- clock ---------- */
  function updateClocks() {
    const now = new Date();
    const time = YOS.formatTime(now);
    $('tray-time').textContent = time;
    $('tray-date').textContent = now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate();
    $('lock-clock').textContent = time;
    $('lock-date').textContent = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 ' + WEEK[now.getDay()];
    const nclock = $('notif-clock');
    if (nclock) nclock.textContent = time + ':' + pad(now.getSeconds());
    $('tray-clock').title = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 ' + WEEK[now.getDay()];
  }

  /* ---------- profile ---------- */
  function updateProfileUI() {
    const name = YOS.prefs.username || 'Administrator';
    $('start-username').textContent = name;
    $('start-avatar').textContent = initial(name);
    $('lock-avatar').textContent = initial(name);
    $('lock-username').textContent = name;
    document.querySelectorAll('.files-avatar').forEach((el) => { el.textContent = initial(name); });
  }

  /* ---------- lock ---------- */
  function lockScreen() {
    closePanels();
    lockOpen = true;
    const el = $('lock-screen');
    el.hidden = false;
    updateClocks();
    requestAnimationFrame(() => el.classList.add('is-open'));
  }

  function unlockScreen() {
    if (!lockOpen) return;
    lockOpen = false;
    const el = $('lock-screen');
    el.classList.remove('is-open');
    setTimeout(() => { el.hidden = true; }, 420);
  }

  /* ---------- alt-tab / task view ---------- */
  function buildAltTab(wins, activeIndex, persistent) {
    const el = $('alt-tab');
    el.innerHTML = wins.map((w, i) => {
      const app = YOS.getApp(w.appId);
      return '<button class="alt-tab-item' + (i === activeIndex ? ' is-active' : '') + '" data-win="' + w.id + '">' +
        appIconHTML(app) + '<span>' + YOS.escapeHTML(w.title) + '</span></button>';
    }).join('');
    el.hidden = false;
    el.dataset.persistent = persistent ? '1' : '';
    el.querySelectorAll('[data-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const win = YOS.wm.windows.find((w) => w.id === btn.dataset.win);
        if (win) YOS.wm.activate(win);
        hideAltTab();
      });
    });
  }

  function hideAltTab() {
    clearTimeout(altHideTimer);
    altState = null;
    $('alt-tab').hidden = true;
  }

  function cycleWindows(reverse) {
    const wins = YOS.wm.windows.filter((w) => !w.closed && !w.minimized).sort((a, b) => (parseInt(b.el.style.zIndex) || 0) - (parseInt(a.el.style.zIndex) || 0));
    if (wins.length < 2) {
      if (wins.length === 1) YOS.wm.activate(wins[0]);
      return;
    }
    if (!altState) altState = { wins, index: 0 };
    altState.index = (altState.index + (reverse ? -1 : 1) + altState.wins.length) % altState.wins.length;
    buildAltTab(altState.wins, altState.index, false);
    clearTimeout(altHideTimer);
    altHideTimer = setTimeout(() => {
      if (altState) YOS.wm.activate(altState.wins[altState.index]);
      hideAltTab();
    }, 900);
  }

  function showTaskView() {
    if (!$('alt-tab').hidden) { hideAltTab(); return; }
    const wins = YOS.wm.windows.filter((w) => !w.closed);
    if (!wins.length) { YOS.toast('没有打开的窗口', { icon: 'taskView' }); return; }
    const activeIdx = Math.max(0, wins.findIndex((w) => w.id === YOS.wm.activeId));
    buildAltTab(wins, activeIdx, true);
  }

  /* ---------- show desktop ---------- */
  let desktopHidden = false;
  function toggleShowDesktop() {
    const wins = YOS.wm.windows.filter((w) => !w.closed);
    if (!wins.length) return;
    if (desktopHidden) {
      wins.forEach((w) => { if (w.minimized) YOS.wm.restore(w); });
      desktopHidden = false;
    } else {
      const visible = wins.filter((w) => !w.minimized);
      if (!visible.length) return;
      visible.forEach((w) => YOS.wm.minimize(w));
      desktopHidden = true;
    }
  }

  /* ---------- boot ---------- */
  function initBoot() {
    const boot = $('boot-screen');
    $('boot-logo').innerHTML = YOS.logo(0);
    function finish() {
      if (bootDone) return;
      bootDone = true;
      boot.classList.add('is-hidden');
      document.body.classList.add('is-ready');
      setTimeout(() => { boot.style.display = 'none'; }, 600);
    }
    if (YOS.prefs.boot === false) setTimeout(finish, 60);
    else setTimeout(finish, 1700);
    boot.addEventListener('click', finish);
    window.addEventListener('keydown', (e) => { if (!bootDone && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) finish(); });
  }

  /* ---------- keyboard ---------- */
  function initKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (lockOpen) {
        if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); unlockScreen(); }
        return;
      }
      const meta = e.metaKey;

      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        cycleWindows(e.shiftKey);
        return;
      }
      if (meta && e.key === 'Tab') {
        e.preventDefault();
        cycleWindows(false);
        return;
      }
      if (meta && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        closePanels();
        YOS.wm.open('files');
        return;
      }
      if (meta && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        toggleShowDesktop();
        return;
      }
      if (meta && (e.key === 'i' || e.key === 'I')) {
        e.preventDefault();
        closePanels();
        YOS.wm.open('settings');
        return;
      }
      if (meta && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        lockScreen();
        return;
      }
      if (meta && e.key === 'Meta') {
        e.preventDefault();
        toggleStart();
        return;
      }
      if (e.altKey && e.key === 'F4') {
        e.preventDefault();
        const active = YOS.wm.getActive();
        if (active) YOS.wm.close(active);
        return;
      }
      if (meta && e.key === ',') {
        e.preventDefault();
        closePanels();
        YOS.wm.open('settings');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (searchOpen) closeSearch(); else openSearch();
        return;
      }
      if (e.key === 'Escape') {
        if (!$('alt-tab').hidden) { hideAltTab(); return; }
        if (startOpen) closeStart();
        else if (quickOpen) closeQuick();
        else if (notifOpen) closeNotif();
        else if (searchOpen) closeSearch();
        else YOS.closeContextMenu();
      }
    });

    document.addEventListener('keyup', (e) => {
      if (e.key === 'Alt' && altState && $('alt-tab').dataset.persistent !== '1') {
        YOS.wm.activate(altState.wins[altState.index]);
        hideAltTab();
        return;
      }
      if (e.key === 'Tab' && !e.altKey && altState && $('alt-tab').dataset.persistent !== '1') {
        YOS.wm.activate(altState.wins[altState.index]);
        hideAltTab();
      }
    });
  }

  /* ---------- init ---------- */
  function init() {
    applyAppMeta();
    YOS.applyPreferences();
    setIcons();
    buildTaskbar();
    buildDesktopIcons();
    buildStart();
    buildQuick();
    buildNotifications();
    buildSearch();
    updateProfileUI();
    updateClocks();
    setInterval(updateClocks, 1000);

    YOS.wm.init();

    $('start-button').addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });
    $('task-view').addEventListener('click', (e) => { e.stopPropagation(); showTaskView(); });
    $('show-desktop').addEventListener('click', toggleShowDesktop);
    $('lock-unlock').addEventListener('click', unlockScreen);

    $('os').addEventListener('contextmenu', (e) => {
      if (e.target.closest('.window, .taskbar, .start-menu, .flyout, .search-overlay, .lock-screen, .ctx-menu, .dialog-backdrop, .toast-stack, .alt-tab')) return;
      if (e.target.closest('.desktop-icon')) return;
      e.preventDefault();
      closePanels();
      desktopMenu(e);
    });

    $('os').addEventListener('pointerdown', (e) => {
      if (startOpen && !e.target.closest('.start-menu') && !e.target.closest('#start-button')) closeStart();
      if (quickOpen && !e.target.closest('.quick-flyout') && !e.target.closest('#tray-quick')) closeQuick();
      if (notifOpen && !e.target.closest('.notif-flyout') && !e.target.closest('#tray-clock') && !e.target.closest('#tray-bell')) closeNotif();
      if (!e.target.closest('.desktop-icon')) {
        $('desktop-icons').querySelectorAll('.desktop-icon').forEach((i) => i.classList.remove('is-selected'));
      }
    });

    YOS.on('windows:changed', () => {
      buildTaskbar();
      if (!$('alt-tab').hidden && $('alt-tab').dataset.persistent !== '1') hideAltTab();
    });

    YOS.on('prefs:applied', () => {
      updateProfileUI();
      buildDesktopIcons();
    });

    YOS.on('files:changed', () => {
      if (startOpen) renderStart($('start-input').value.trim());
    });

    YOS.lockScreen = lockScreen;
    YOS.unlockScreen = unlockScreen;
    YOS.showStart = openStart;

    initKeyboard();
    initBoot();
    updateProfileUI();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
