/* =========================================================
   欲海星辰 OS · Window manager (Windows 11 behaviour)
   Caption buttons, snapping, Aero snap preview, title menus.
   ========================================================= */
(function () {
  const YOS = window.YOS = window.YOS || {};
  const MIN_W = 340;
  const MIN_H = 220;
  const SNAP_EDGE = 8;

  const wm = {
    layer: null,
    windows: [],
    z: 20,
    seq: 0,
    activeId: null
  };

  function layerRect() {
    return wm.layer ? wm.layer.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight, left: 0, top: 0 };
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function emitChange() {
    YOS.emit('windows:changed', {
      active: wm.activeId,
      windows: wm.windows.map((w) => ({ id: w.id, appId: w.appId, title: w.title, minimized: w.minimized }))
    });
  }

  function activate(win) {
    if (!win || win.closed) return;
    if (YOS.closeContextMenu) YOS.closeContextMenu();
    wm.windows.forEach((w) => w.el.classList.toggle('is-active', w === win));
    wm.activeId = win.id;
    win.el.style.zIndex = ++wm.z;
    if (win.minimized) restore(win);
    const ae = document.activeElement;
    if (!(ae && win.body.contains(ae))) win.el.focus({ preventScroll: true });
    emitChange();
  }

  function updateHeader(win, title, subtitle) {
    if (!win || win.closed) return;
    if (title) {
      win.title = title;
      win.el.querySelector('.win-name').textContent = title;
      win.el.setAttribute('aria-label', title);
    }
    if (subtitle !== undefined) {
      win.subtitle = subtitle;
      const sub = win.el.querySelector('.win-sub');
      sub.textContent = subtitle || '';
      sub.hidden = !subtitle;
    }
    emitChange();
  }

  function setMaxIcon(win, isRestore) {
    const btn = win.el.querySelector('[data-act="max"]');
    if (!btn) return;
    btn.innerHTML = YOS.icon(isRestore ? 'restore' : 'maximize');
    btn.title = isRestore ? '向下还原' : '最大化';
    btn.setAttribute('aria-label', isRestore ? '向下还原' : '最大化');
  }

  function currentRect(win) {
    return {
      left: parseInt(win.el.style.left) || 0,
      top: parseInt(win.el.style.top) || 0,
      width: win.el.offsetWidth,
      height: win.el.offsetHeight
    };
  }

  function setRect(win, r) {
    win.el.style.left = Math.round(r.left) + 'px';
    win.el.style.top = Math.round(r.top) + 'px';
    win.el.style.width = Math.round(r.width) + 'px';
    win.el.style.height = Math.round(r.height) + 'px';
  }

  function clearState(win) {
    win.maximized = false;
    win.snap = null;
    win.el.classList.remove('is-maximized', 'is-snapped');
    setMaxIcon(win, false);
  }

  function fillLayer(win) {
    const L = layerRect();
    setRect(win, { left: 0, top: 0, width: L.width, height: L.height });
    win.maximized = true;
    win.snap = null;
    win.el.classList.add('is-maximized');
    win.el.classList.remove('is-snapped');
    setMaxIcon(win, true);
  }

  function snapTo(win, zone) {
    if (!win.restoreRect || win.maximized || win.snap) {
      win.restoreRect = currentRect(win);
    }
    const L = layerRect();
    const halfW = L.width / 2;
    const halfH = L.height / 2;
    let r;
    if (zone === 'left') r = { left: 0, top: 0, width: halfW, height: L.height };
    else if (zone === 'right') r = { left: halfW, top: 0, width: halfW, height: L.height };
    else if (zone === 'tl') r = { left: 0, top: 0, width: halfW, height: halfH };
    else if (zone === 'tr') r = { left: halfW, top: 0, width: halfW, height: halfH };
    else if (zone === 'bl') r = { left: 0, top: halfH, width: halfW, height: halfH };
    else if (zone === 'br') r = { left: halfW, top: halfH, width: halfW, height: halfH };
    else { fillLayer(win); return; }
    setRect(win, r);
    win.maximized = false;
    win.snap = zone;
    win.el.classList.remove('is-maximized');
    win.el.classList.add('is-snapped');
    setMaxIcon(win, true);
  }

  function maximize(win) {
    if (!win || win.closed) return;
    if (win.maximized || win.snap) {
      restoreWindow(win);
    } else {
      win.restoreRect = currentRect(win);
      fillLayer(win);
    }
    activate(win);
  }

  function restoreWindow(win) {
    const r = win.restoreRect || { left: 40, top: 40, width: 900, height: 600 };
    clearState(win);
    setRect(win, r);
    win.restoreRect = null;
    activate(win);
  }

  function close(win) {
    if (!win || win.closed) return;
    win.closed = true;
    try { if (win.api && win.api.destroy) win.api.destroy(); } catch (e) { console.error(e); }
    win.el.classList.add('is-closing');
    setTimeout(() => {
      win.el.remove();
      wm.windows = wm.windows.filter((w) => w !== win);
      if (wm.activeId === win.id) {
        wm.activeId = null;
        const next = wm.windows.filter((w) => !w.minimized).sort((a, b) => (parseInt(b.el.style.zIndex) || 0) - (parseInt(a.el.style.zIndex) || 0))[0];
        if (next) activate(next);
      }
      emitChange();
    }, 150);
  }

  function minimize(win) {
    if (!win || win.closed) return;
    win.minimized = true;
    if (win.maximized || win.snap) {
      win.restoreRect = win.restoreRect || currentRect(win);
    }
    win.el.classList.add('is-minimizing');
    setTimeout(() => {
      if (!win.minimized) return;
      win.el.style.display = 'none';
      win.el.classList.remove('is-minimizing');
    }, 160);
    if (wm.activeId === win.id) {
      wm.activeId = null;
      const next = wm.windows.filter((w) => w !== win && !w.minimized).sort((a, b) => (parseInt(b.el.style.zIndex) || 0) - (parseInt(a.el.style.zIndex) || 0))[0];
      if (next) activate(next);
    }
    emitChange();
  }

  function restore(win) {
    if (!win || win.closed) return;
    win.minimized = false;
    win.el.style.display = '';
    win.el.classList.remove('is-minimizing');
    win.el.classList.add('is-restoring');
    setTimeout(() => win.el.classList.remove('is-restoring'), 200);
    activate(win);
  }

  /* ---------- snap preview ---------- */
  let previewZone = null;

  function showPreview(zone) {
    const el = document.getElementById('snap-preview');
    if (!el) return;
    if (!zone) {
      el.hidden = true;
      previewZone = null;
      return;
    }
    if (previewZone === zone) return;
    previewZone = zone;
    const L = layerRect();
    const halfW = Math.round(L.width / 2);
    const halfH = Math.round(L.height / 2);
    let r;
    if (zone === 'left') r = { left: 0, top: 0, width: halfW, height: L.height };
    else if (zone === 'right') r = { left: L.width - halfW, top: 0, width: halfW, height: L.height };
    else if (zone === 'tl') r = { left: 0, top: 0, width: halfW, height: halfH };
    else if (zone === 'tr') r = { left: L.width - halfW, top: 0, width: halfW, height: halfH };
    else if (zone === 'bl') r = { left: 0, top: L.height - halfH, width: halfW, height: halfH };
    else if (zone === 'br') r = { left: L.width - halfW, top: L.height - halfH, width: halfW, height: halfH };
    else r = { left: 0, top: 0, width: L.width, height: L.height };
    el.hidden = false;
    el.style.left = (L.left + r.left + 4) + 'px';
    el.style.top = (L.top + r.top + 4) + 'px';
    el.style.width = Math.max(0, r.width - 8) + 'px';
    el.style.height = Math.max(0, r.height - 8) + 'px';
  }

  function zoneFor(ev) {
    const L = layerRect();
    const x = ev.clientX - L.left;
    const y = ev.clientY - L.top;
    if (y <= SNAP_EDGE) {
      if (x < L.width * 0.22) return 'tl';
      if (x > L.width * 0.78) return 'tr';
      return 'max';
    }
    if (x <= SNAP_EDGE) {
      if (y > L.height * 0.72) return 'bl';
      return 'left';
    }
    if (x >= L.width - SNAP_EDGE) {
      if (y > L.height * 0.72) return 'br';
      return 'right';
    }
    return null;
  }

  /* ---------- drag ---------- */
  function makeDraggable(win) {
    const bar = win.el.querySelector('.window-bar');
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('button, input, select, a')) return;
      activate(win);
      const L = layerRect();
      let rect = currentRect(win);
      let wasMax = win.maximized || !!win.snap;
      const savedRestore = win.restoreRect ? Object.assign({}, win.restoreRect) : null;
      if (wasMax) {
        const width = savedRestore ? savedRestore.width : Math.min(980, L.width - 80);
        const height = savedRestore ? savedRestore.height : Math.min(660, L.height - 60);
        clearState(win);
        win.el.style.width = width + 'px';
        win.el.style.height = height + 'px';
        const left = clamp(e.clientX - L.left - width / 2, 0, Math.max(0, L.width - width));
        const top = clamp(e.clientY - L.top - 16, 0, Math.max(0, L.height - 40));
        win.el.style.left = left + 'px';
        win.el.style.top = top + 'px';
        rect = { left: left, top: top, width: width, height: height };
      }
      const offsetX = e.clientX - L.left - rect.left;
      const offsetY = e.clientY - L.top - rect.top;
      let moved = false;
      let zone = null;
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      win.el.classList.add('is-dragging');

      const move = (ev) => {
        const dx = Math.abs(ev.clientX - (L.left + rect.left + offsetX));
        const dy = Math.abs(ev.clientY - (L.top + rect.top + offsetY));
        if (!moved && dx + dy < 3) return;
        moved = true;
        const left = clamp(ev.clientX - L.left - offsetX, -rect.width + 120, L.width - 120);
        const top = clamp(ev.clientY - L.top - offsetY, 0, L.height - 36);
        win.el.style.left = left + 'px';
        win.el.style.top = top + 'px';
        zone = zoneFor(ev);
        showPreview(zone);
      };
      const up = () => {
        win.el.classList.remove('is-dragging');
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
        showPreview(null);
        if (moved && zone) {
          if (zone === 'max') snapTo(win, 'max');
          else snapTo(win, zone);
        }
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });

    bar.addEventListener('dblclick', (e) => {
      if (e.target.closest('button, input, select, a')) return;
      maximize(win);
    });

    bar.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      systemMenu(win, e);
    });
  }

  function systemMenu(win, e) {
    const isBig = win.maximized || !!win.snap;
    YOS.contextMenu(e, [
      { label: '还原', icon: 'restore', disabled: !isBig, action: () => restoreWindow(win) },
      { label: '移动', icon: 'more', action: () => YOS.toast('按住标题栏拖动窗口', { icon: 'info' }) },
      { label: '大小', icon: 'maximize', action: () => YOS.toast('拖动窗口边缘调整大小', { icon: 'info' }) },
      { sep: true },
      { label: '最小化', icon: 'minimize', action: () => minimize(win) },
      { label: '最大化', icon: 'maximize', disabled: isBig, action: () => maximize(win) },
      { sep: true },
      { label: '关闭', icon: 'close', shortcut: 'Alt+F4', danger: true, action: () => close(win) }
    ]);
  }

  function makeResizable(win) {
    win.el.querySelectorAll('.rz').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        activate(win);
        if (win.maximized || win.snap) {
          // Windows keeps snapped size when resizing starts: restore first.
          const r = win.restoreRect || currentRect(win);
          clearState(win);
          setRect(win, r);
        }
        const dir = handle.dataset.dir;
        const startX = e.clientX;
        const startY = e.clientY;
        const L = layerRect();
        const rect = currentRect(win);
        const minW = Math.max(300, win.app.minWidth || MIN_W);
        const minH = Math.max(170, win.app.minHeight || MIN_H);
        win.el.classList.add('is-resizing');
        try { handle.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }

        const move = (ev) => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          let left = rect.left;
          let top = rect.top;
          let width = rect.width;
          let height = rect.height;
          if (dir.includes('e')) width = clamp(rect.width + dx, minW, L.width - rect.left);
          if (dir.includes('s')) height = clamp(rect.height + dy, minH, L.height - rect.top);
          if (dir.includes('w')) {
            width = clamp(rect.width - dx, minW, rect.left + rect.width);
            left = rect.left + rect.width - width;
          }
          if (dir.includes('n')) {
            height = clamp(rect.height - dy, minH, rect.top + rect.height);
            top = rect.top + rect.height - height;
          }
          setRect(win, { left, top, width, height });
        };
        const up = () => {
          win.el.classList.remove('is-resizing');
          handle.removeEventListener('pointermove', move);
          handle.removeEventListener('pointerup', up);
          handle.removeEventListener('pointercancel', up);
          emitChange();
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', up);
        handle.addEventListener('pointercancel', up);
      });
    });
  }

  function createShell(win) {
    const app = win.app;
    const el = document.createElement('section');
    el.className = 'window opening';
    el.dataset.windowId = win.id;
    el.tabIndex = -1;
    el.innerHTML =
      '<div class="window-frame">' +
        '<header class="window-bar">' +
          '<div class="window-title">' +
            '<span class="win-mini-icon">' + YOS.icon(app.icon) + '</span>' +
            '<span class="win-name">' + YOS.escapeHTML(app.name) + '</span>' +
            '<span class="win-sub" hidden></span>' +
          '</div>' +
          '<div class="window-controls">' +
            '<button class="win-ctl" data-act="min" title="最小化" aria-label="最小化">' + YOS.icon('minimize') + '</button>' +
            '<button class="win-ctl" data-act="max" title="最大化" aria-label="最大化">' + YOS.icon('maximize') + '</button>' +
            '<button class="win-ctl win-close" data-act="close" title="关闭" aria-label="关闭">' + YOS.icon('close') + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="window-body"></div>' +
        '<div class="rz rz-n" data-dir="n"></div><div class="rz rz-s" data-dir="s"></div>' +
        '<div class="rz rz-e" data-dir="e"></div><div class="rz rz-w" data-dir="w"></div>' +
        '<div class="rz rz-ne" data-dir="ne"></div><div class="rz rz-nw" data-dir="nw"></div>' +
        '<div class="rz rz-se" data-dir="se"></div><div class="rz rz-sw" data-dir="sw"></div>' +
      '</div>';
    return el;
  }

  function open(appId, options) {
    const app = YOS.getApp(appId);
    if (!app) {
      YOS.toast('没有找到应用：' + appId, { type: 'error' });
      return null;
    }

    if (app.singleton) {
      const existing = wm.windows.find((w) => w.appId === appId && !w.closed);
      if (existing) {
        if (options && existing.api && existing.api.openOptions) existing.api.openOptions(options);
        activate(existing);
        return existing;
      }
    }

    const L = layerRect();
    const width = Math.min(app.width || 980, Math.max(320, L.width - 24));
    const height = Math.min(app.height || 660, Math.max(240, L.height - 20));
    const cascade = (wm.windows.length % 6) * 22;
    const left = clamp((L.width - width) / 2 + cascade - 40, 0, Math.max(0, L.width - width));
    const top = clamp((L.height - height) / 2 + cascade - 34, 0, Math.max(0, L.height - height));

    const win = {
      id: 'win_' + (++wm.seq),
      appId,
      app,
      title: app.name,
      subtitle: '',
      el: null,
      body: null,
      api: null,
      minimized: false,
      maximized: false,
      snap: null,
      closed: false,
      restoreRect: null
    };

    const el = createShell(win);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.width = width + 'px';
    el.style.height = height + 'px';
    el.style.zIndex = ++wm.z;
    wm.layer.appendChild(el);
    win.el = el;
    win.body = el.querySelector('.window-body');
    // 手机 / 小屏自动最大化，避免窗口挤在一起
    if (L.width < 700 || L.height < 560) maximize(win);

    const api = {
      el,
      body: win.body,
      windowId: win.id,
      options: options || {},
      setTitle(title, subtitle) { updateHeader(win, title, subtitle); },
      setSubtitle(subtitle) { updateHeader(win, null, subtitle); },
      openApp(id, opts) { return open(id, opts); },
      close() { close(win); },
      minimize() { minimize(win); },
      maximize() { maximize(win); },
      focus() { activate(win); }
    };

    el.querySelector('[data-act="close"]').addEventListener('click', (e) => { e.stopPropagation(); close(win); });
    el.querySelector('[data-act="min"]').addEventListener('click', (e) => { e.stopPropagation(); minimize(win); });
    el.querySelector('[data-act="max"]').addEventListener('click', (e) => { e.stopPropagation(); maximize(win); });
    el.addEventListener('pointerdown', () => activate(win), true);
    makeDraggable(win);
    makeResizable(win);

    wm.windows.push(win);
    try {
      const mounted = app.mount(win.body, api);
      if (mounted && typeof mounted === 'object') win.api = mounted;
    } catch (err) {
      console.error(err);
      win.body.innerHTML = '<div class="app-crash"><div class="app-crash-icon">' + YOS.icon('info') + '</div><h3>此应用遇到问题</h3><p>' + YOS.escapeHTML(err.message || String(err)) + '</p><button class="btn btn-primary">关闭窗口</button></div>';
      win.body.querySelector('button').addEventListener('click', () => close(win));
    }
    activate(win);
    setTimeout(() => el.classList.remove('opening'), 400);
    emitChange();
    return win;
  }

  function closeAll() {
    wm.windows.slice().forEach(close);
  }

  function getActive() {
    return wm.windows.find((w) => w.id === wm.activeId) || null;
  }

  wm.open = open;
  wm.close = close;
  wm.minimize = minimize;
  wm.restore = restore;
  wm.maximize = maximize;
  wm.closeAll = closeAll;
  wm.activate = activate;
  wm.getActive = getActive;
  wm.updateHeader = updateHeader;
  wm.snapTo = snapTo;

  wm.init = function () {
    wm.layer = document.getElementById('window-layer');
    window.addEventListener('resize', YOS.debounce(() => {
      const L = layerRect();
      wm.windows.forEach((w) => {
        if (w.maximized) {
          setRect(w, { left: 0, top: 0, width: L.width, height: L.height });
          return;
        }
        if (w.snap) {
          snapTo(w, w.snap);
          return;
        }
        const rect = currentRect(w);
        const width = Math.min(rect.width, L.width);
        const height = Math.min(rect.height, L.height);
        setRect(w, {
          left: clamp(rect.left, 0, Math.max(0, L.width - width)),
          top: clamp(rect.top, 0, Math.max(0, L.height - height)),
          width: width,
          height: height
        });
      });
    }, 120));
  };

  YOS.wm = wm;
})();
