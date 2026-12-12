/* =========================================================
   欲海星辰 OS · UI utilities & app registry
   ========================================================= */
(function () {
  const YOS = window.YOS = window.YOS || {};

  YOS.apps = [];
  YOS.appById = {};

  YOS.registerApp = function (def) {
    if (!def || !def.id) return;
    YOS.apps.push(def);
    YOS.appById[def.id] = def;
  };

  YOS.getApp = function (id) {
    return YOS.appById[id] || null;
  };

  YOS.escapeHTML = function (value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  YOS.appIconHTML = function (app, extraClass) {
    if (!app) return '';
    const colors = app.colors || ['#7c6cff', '#45d6ff'];
    return '<span class="app-tile ' + (extraClass || '') + '" style="--ai-a:' + colors[0] + ';--ai-b:' + colors[1] + '">' +
      '<span class="app-tile-glow"></span>' + YOS.icon(app.icon) + '</span>';
  };

  YOS.formatTime = function (date, withSeconds) {
    const d = date || new Date();
    const h24 = YOS.prefs.clock24 !== false;
    let h = d.getHours();
    let suffix = '';
    if (!h24) {
      suffix = h >= 12 ? ' PM' : ' AM';
      h = h % 12 || 12;
    }
    const m = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    return (h24 ? String(h).padStart(2, '0') : h) + ':' + m + (withSeconds ? ':' + s : '') + suffix;
  };

  YOS.formatDate = function (date) {
    const d = date || new Date();
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + week;
  };

  YOS.relativeTime = function (ts) {
    if (!ts) return '';
    const diff = Date.now() - ts;
    if (diff < 60 * 1000) return '刚刚';
    if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 7 * 24 * 60 * 60 * 1000) return Math.floor(diff / 86400000) + ' 天前';
    const d = new Date(ts);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  };

  YOS.formatBytes = function (bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + units[i];
  };

  /* ---------- toast ---------- */
  YOS.toast = function (message, options) {
    const opts = options || {};
    let stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = 'toast toast-' + (opts.type || 'default');
    el.innerHTML = '<span class="toast-icon">' + YOS.icon(opts.icon || (opts.type === 'error' ? 'info' : 'check')) + '</span>' +
      '<span class="toast-text">' + YOS.escapeHTML(message) + '</span>' +
      (opts.action ? '<button class="toast-action">' + YOS.escapeHTML(opts.action.label) + '</button>' : '');
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    const close = () => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 250);
    };
    const timer = setTimeout(close, opts.duration || 3000);
    if (opts.action && opts.action.run) {
      el.querySelector('.toast-action').addEventListener('click', () => {
        clearTimeout(timer);
        close();
        opts.action.run();
      });
    }
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('.toast-action')) return;
      clearTimeout(timer);
      close();
    });
    return close;
  };

  /* ---------- dialogs ---------- */
  function buildDialog(options) {
    const opts = Object.assign({
      title: '提示',
      message: '',
      input: false,
      value: '',
      placeholder: '',
      confirmText: '确定',
      cancelText: '取消',
      tone: 'default',
      list: null
    }, options || {});

    const backdrop = document.createElement('div');
    backdrop.className = 'dialog-backdrop';
    backdrop.innerHTML =
      '<div class="dialog-card" role="dialog" aria-modal="true">' +
        '<div class="dialog-halo"></div>' +
        '<div class="dialog-head">' +
          '<div><h3>' + YOS.escapeHTML(opts.title) + '</h3>' +
          (opts.message ? '<p>' + opts.message + '</p>' : '') + '</div>' +
          '<button class="dialog-x" aria-label="关闭">' + YOS.icon('close') + '</button>' +
        '</div>' +
        (opts.input ? '<input class="dialog-input" type="text" value="' + YOS.escapeHTML(opts.value) + '" placeholder="' + YOS.escapeHTML(opts.placeholder) + '">' : '') +
        (opts.list ? '<div class="dialog-list">' + opts.list.map((item) =>
          '<button class="dialog-file" data-id="' + YOS.escapeHTML(item.id) + '">' +
            '<span class="dialog-file-icon">' + YOS.icon(item.icon || 'writer') + '</span>' +
            '<span><strong>' + YOS.escapeHTML(item.name) + '</strong><small>' + YOS.escapeHTML(item.sub || '') + '</small></span>' +
            YOS.icon('chevronRight') +
          '</button>').join('') + '</div>' : '') +
        '<div class="dialog-actions">' +
          '<button class="btn btn-ghost dialog-cancel">' + YOS.escapeHTML(opts.cancelText) + '</button>' +
          '<button class="btn btn-primary dialog-confirm' + (opts.tone === 'danger' ? ' is-danger' : '') + '">' + YOS.escapeHTML(opts.confirmText) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('is-open'));

    const input = backdrop.querySelector('.dialog-input');
    if (input) setTimeout(() => { input.focus(); input.select(); }, 80);

    return new Promise((resolve) => {
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        backdrop.classList.remove('is-open');
        setTimeout(() => backdrop.remove(), 180);
        resolve(val);
      };
      const confirm = () => finish(opts.list ? true : (opts.input ? (input.value.trim() || '') : true));
      backdrop.querySelector('.dialog-x').addEventListener('click', () => finish(null));
      backdrop.querySelector('.dialog-cancel').addEventListener('click', () => finish(null));
      backdrop.querySelector('.dialog-confirm').addEventListener('click', confirm);
      backdrop.addEventListener('pointerdown', (e) => {
        if (e.target === backdrop) finish(null);
      });
      if (opts.list) {
        backdrop.querySelectorAll('.dialog-file').forEach((btn) => {
          btn.addEventListener('click', () => finish(btn.dataset.id));
        });
      }
      backdrop.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); finish(null); }
        if (e.key === 'Enter' && !opts.list) { e.preventDefault(); confirm(); }
      });
      if (!opts.list) {
        setTimeout(() => backdrop.querySelector('.dialog-confirm').focus(), opts.input ? 90 : 60);
      }
    });
  }

  YOS.confirm = function (options) {
    return buildDialog(Object.assign({ confirmText: '确定' }, options || {})).then((v) => !!v);
  };

  YOS.prompt = function (options) {
    return buildDialog(Object.assign({ input: true, confirmText: '保存' }, options || {}));
  };

  YOS.pickFile = function (options) {
    const opts = options || {};
    const docs = YOS.fs.byType(opts.type || 'writer');
    if (!docs.length) {
      return Promise.resolve(null);
    }
    const icon = { writer: 'writer', sheets: 'sheets', slides: 'slides' }[opts.type || 'writer'];
    return buildDialog({
      title: opts.title || '打开文件',
      message: opts.message || '选择一个文件',
      cancelText: '取消',
      confirmText: '打开',
      list: docs.map((d) => ({ id: d.id, name: d.name, icon, sub: YOS.relativeTime(d.updated) + ' · ' + (d.type === 'writer' ? '文档' : d.type === 'sheets' ? '表格' : '演示') }))
    }).then((id) => id ? YOS.fs.get(id) : null);
  };

  /* ---------- context menu ---------- */
  const menuState = { open: false, el: null, submenus: [] };

  function closeContextMenu() {
    if (!menuState.open) return;
    menuState.open = false;
    if (menuState.el) {
      const el = menuState.el;
      el.classList.remove('is-open');
      setTimeout(() => { if (!menuState.open) el.remove(); }, 120);
    }
    menuState.el = null;
    menuState.submenus = [];
    document.removeEventListener('pointerdown', onDocDown, true);
    document.removeEventListener('keydown', onMenuKey, true);
    window.removeEventListener('blur', closeContextMenu);
    window.removeEventListener('resize', closeContextMenu);
  }

  function onDocDown(e) {
    if (menuState.el && menuState.el.contains(e.target)) return;
    closeContextMenu();
  }

  function onMenuKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeContextMenu();
    }
  }

  function buildMenu(items, level) {
    const el = document.createElement('div');
    el.className = 'ctx-menu' + (level ? ' ctx-submenu' : '');
    items.forEach((item) => {
      if (!item) return;
      if (item.sep) {
        const sep = document.createElement('div');
        sep.className = 'ctx-sep';
        el.appendChild(sep);
        return;
      }
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ctx-item' + (item.danger ? ' is-danger' : '') + (item.disabled ? ' is-disabled' : '');
      if (item.checked) row.classList.add('is-checked');
      row.innerHTML =
        '<span class="ctx-icon">' + (item.checked ? YOS.icon('check') : item.icon ? YOS.icon(item.icon) : '') + '</span>' +
        '<span class="ctx-label">' + YOS.escapeHTML(item.label) + '</span>' +
        (item.shortcut ? '<span class="ctx-shortcut">' + YOS.escapeHTML(item.shortcut) + '</span>' : '') +
        (item.submenu ? '<span class="ctx-arrow">' + YOS.icon('chevronRight') + '</span>' : '');
      if (item.disabled) {
        row.disabled = true;
      } else if (item.submenu) {
        const openSub = () => {
          closeSubsExcept(row);
          const sub = buildMenu(item.submenu, level + 1);
          sub.style.visibility = 'hidden';
          const parentMenu = row.closest('.ctx-menu') || menuState.el;
          parentMenu.appendChild(sub);
          // .ctx-menu 是 position:fixed，子菜单必须用视口坐标定位
          const r = row.getBoundingClientRect();
          const pr = parentMenu.getBoundingClientRect();
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const sr = sub.getBoundingClientRect();
          let left = pr.right - 6;
          let top = r.top - 5;
          if (left + sr.width > vw - 8) left = Math.max(8, pr.left - sr.width + 6);
          if (top + sr.height > vh - 8) top = Math.max(8, vh - sr.height - 8);
          if (top < 8) top = 8;
          sub.style.left = left + 'px';
          sub.style.top = top + 'px';
          sub.style.visibility = '';
          sub.classList.add('is-open'); // 缺这个类时 opacity 恒为 0，子菜单不可见
          menuState.submenus.push({ row, sub });
        };
        row.addEventListener('pointerenter', openSub);
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!menuState.submenus.some((s) => s.row === row)) openSub();
        });
      } else {
        row.addEventListener('pointerenter', () => closeSubsExcept(row));
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          closeContextMenu();
          if (item.action) setTimeout(() => item.action(), 0);
        });
      }
      el.appendChild(row);
    });
    return el;
  }

  function closeSubs() {
    closeSubsExcept(null);
  }

  // 关闭子菜单，但保留鼠标当前所在的那个（否则一碰到子菜单项它就把自己关掉）
  function closeSubsExcept(target) {
    menuState.submenus = menuState.submenus.filter(({ sub }) => {
      if (target && sub.contains(target)) return true;
      sub.remove();
      return false;
    });
  }

  YOS.contextMenu = function (x, y, items) {
    if (typeof x === 'object' && x) {
      const e = x;
      items = y;
      x = e.clientX;
      y = e.clientY;
    }
    closeContextMenu();
    let root = document.getElementById('context-menu-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'context-menu-root';
      document.body.appendChild(root);
    }
    const menu = buildMenu(items || [], 0);
    root.appendChild(menu);
    menuState.el = menu;
    menuState.open = true;
    document.body.appendChild(root);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = menu.getBoundingClientRect();
    let left = x;
    let top = y;
    if (left + r.width > vw - 8) left = Math.max(8, x - r.width);
    if (top + r.height > vh - 8) top = Math.max(8, vh - r.height - 8);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    menu.classList.add('is-open');

    setTimeout(() => {
      document.addEventListener('pointerdown', onDocDown, true);
      document.addEventListener('keydown', onMenuKey, true);
    }, 0);
    window.addEventListener('blur', closeContextMenu);
    window.addEventListener('resize', closeContextMenu);
    return { close: closeContextMenu };
  };

  YOS.closeContextMenu = closeContextMenu;

  /* ---------- file helpers ---------- */
  YOS.download = function (filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  YOS.openFile = function (doc) {
    if (!doc) return;
    const map = { writer: 'writer', sheets: 'sheets', slides: 'slides', text: 'writer' };
    const appId = map[doc.type];
    if (!appId) return;
    YOS.fs.setLast(doc.type, doc.id);
    YOS.emit('file:opened', doc);
    if (YOS.wm && YOS.wm.open) YOS.wm.open(appId, { fileId: doc.id });
  };

  YOS.fileMeta = function (type) {
    const map = {
      writer: { name: '文档', icon: 'writer', color: '#2b7de9' },
      sheets: { name: '表格', icon: 'sheets', color: '#3fd7b6' },
      slides: { name: '演示', icon: 'slides', color: '#ff8f70' },
      text: { name: '文本', icon: 'notes', color: '#e8c547' }
    };
    return map[type] || map.writer;
  };

  YOS.copyText = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      YOS.toast('已复制到剪贴板', { icon: 'check' });
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      YOS.toast('已复制到剪贴板', { icon: 'check' });
    }
  };

  YOS.debounce = function (fn, wait) {
    let t;
    return function () {
      const args = arguments;
      const ctx = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(ctx, args), wait);
    };
  };

  YOS.ACCENTS = {
    blue: { name: '蓝', a: '#4cc2ff', b: '#0078d4' },
    teal: { name: '青', a: '#2ad1c4', b: '#038387' },
    green: { name: '绿', a: '#6ccb5f', b: '#107c10' },
    purple: { name: '紫', a: '#b48cf2', b: '#8764b8' },
    orange: { name: '橙', a: '#f7a35c', b: '#c25f0a' },
    pink: { name: '粉', a: '#f472b6', b: '#c2397b' }
  };

  YOS.applyPreferences = function () {
    const prefs = YOS.prefs;
    const os = document.getElementById('os');
    if (!os) return;
    os.dataset.wallpaper = prefs.wallpaper || 'bloom';
    os.classList.toggle('no-stars', prefs.stars === false);
    os.classList.toggle('no-blur', prefs.glass === false);
    const accent = YOS.ACCENTS[prefs.accent] || YOS.ACCENTS.blue;
    document.documentElement.style.setProperty('--accent', accent.a);
    document.documentElement.style.setProperty('--accent-2', accent.b);
    document.documentElement.style.setProperty('--accent-soft', accent.a + '2e');
    document.documentElement.style.setProperty('--accent-glow', accent.a + '55');
    const starfield = document.getElementById('starfield');
    if (starfield) starfield.style.opacity = prefs.stars === false ? '0' : '';
    YOS.emit('prefs:applied', prefs);
  };
})();
