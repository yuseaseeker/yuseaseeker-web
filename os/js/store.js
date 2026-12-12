/* =========================================================
   欲海星辰 OS · Store
   Preferences, a tiny virtual file system and shared events.
   ========================================================= */
(function () {
  const YOS = window.YOS = window.YOS || {};

  const canStore = (() => {
    try {
      const k = '__yos_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  })();

  const memory = {};
  const storage = {
    get(key, fallback) {
      try {
        const raw = canStore ? localStorage.getItem(key) : memory[key];
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        const raw = JSON.stringify(value);
        if (canStore) localStorage.setItem(key, raw);
        else memory[key] = raw;
      } catch (e) {
        console.warn('Storage is unavailable', e);
      }
    },
    remove(key) {
      try {
        if (canStore) localStorage.removeItem(key);
        else delete memory[key];
      } catch (e) { /* noop */ }
    }
  };

  /* ---------- events ---------- */
  const listeners = {};
  YOS.on = function (name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
    return () => {
      listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
    };
  };
  YOS.emit = function (name, detail) {
    (listeners[name] || []).forEach((fn) => {
      try { fn(detail); } catch (e) { console.error(e); }
    });
  };

  /* ---------- preferences ---------- */
  const DEFAULT_PREFS = {
    wallpaper: 'bloom',
    accent: 'blue',
    stars: false,
    glass: true,
    clock24: true,
    boot: true,
    username: 'Administrator',
    dockHint: true
  };
  YOS.prefs = Object.assign({}, DEFAULT_PREFS, storage.get('yos.prefs.v2', {}));
  YOS.defaults = DEFAULT_PREFS;
  YOS.savePrefs = function (patch) {
    YOS.prefs = Object.assign({}, YOS.prefs, patch || {});
    storage.set('yos.prefs.v2', YOS.prefs);
    YOS.emit('prefs:changed', YOS.prefs);
    return YOS.prefs;
  };

  /* ---------- virtual file system ---------- */
  const FS_KEY = 'yos.files.v1';
  const LAST_KEY = 'yos.lastfiles.v1';
  let files = null;

  function uid(prefix) {
    return (prefix || 'f') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function makeWriterDoc() {
    const content = `
      <h1>欢迎使用 欲海星辰 OS</h1>
      <p class="doc-lead">这是一个在浏览器中运行的桌面系统，包含文档、表格、演示、浏览器和常用工具。所有文件都保存在本机浏览器存储中。</p>
      <hr>
      <h2>快速开始</h2>
      <ul>
        <li><strong>开始菜单</strong>：按 Win 键或点击任务栏左侧的应用按钮。</li>
        <li><strong>窗口</strong>：拖动标题栏移动窗口，拖到屏幕边缘可贴靠分屏。</li>
        <li><strong>右键菜单</strong>：在桌面、文件或任务栏按钮上点击右键。</li>
        <li><strong>快捷键</strong>：Alt + Tab 切换窗口，Win + D 显示桌面，Win + L 锁定屏幕。</li>
      </ul>
      <h2>办公应用</h2>
      <p>文档、表格和演示支持新建、编辑与自动保存。文件应用可以统一管理这些内容。</p>
      <blockquote>提示：在设置中可以更换壁纸、强调色和显示名称。</blockquote>
      <p>删除这段文字，然后开始你的工作。</p>
      <p class="doc-signature">欲海星辰 OS<br><span>2026 年 12 月</span></p>
    `;
    return {
      id: uid('doc'),
      type: 'writer',
      name: '欢迎使用 欲海星辰 OS',
      content,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
      updated: Date.now() - 1000 * 60 * 18
    };
  }

  function makeSheetDoc() {
    const cells = {
      A1: '2026 年度工作计划',
      A3: '项目', B3: '负责人', C3: '预算', D3: '完成度', E3: '状态', F3: '部门',
      A4: '官网改版', B4: '张伟', C4: '12800', D4: '0.86', E4: '进行中', F4: '市场部',
      A5: '产品摄影', B5: '李娜', C5: '9600', D5: '0.72', E5: '进行中', F5: '设计部',
      A6: '年度报告', B6: '王强', C6: '15400', D6: '0.94', E6: '待审核', F6: '行政部',
      A7: '品牌手册', B7: '刘洋', C7: '7200', D7: '1', E7: '已完成', F7: '设计部',
      A8: '客户回访', B8: '陈静', C8: '11300', D8: '0.58', E8: '未开始', F8: '销售部',
      A9: '合计 / 平均', B9: '', C9: '=SUM(C4:C8)', D9: '=AVERAGE(D4:D8)', E9: '', F9: ''
    };
    const formats = {
      A1: { bold: true, color: '#f0f6fc', bg: '#0a3b5c', size: 15 },
      A3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      B3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      C3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      D3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      E3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      F3: { bold: true, color: '#f0f6fc', bg: '#153a52' },
      A9: { bold: true, color: '#f0f6fc', bg: '#1d2a33' },
      C9: { bold: true, color: '#6ccb5f', bg: '#1d2a33' },
      D9: { bold: true, color: '#6ccb5f', bg: '#1d2a33' },
      D4: { color: '#6ccb5f' },
      D5: { color: '#6ccb5f' },
      D6: { color: '#6ccb5f' },
      D7: { color: '#6ccb5f' },
      D8: { color: '#e6c07b' }
    };
    return {
      id: uid('sheet'),
      type: 'sheets',
      name: '2026 年度工作计划',
      content: {
        cells,
        formats,
        colWidths: { A: 188, B: 118, C: 108, D: 104, E: 100, F: 100 }
      },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
      updated: Date.now() - 1000 * 60 * 60 * 5
    };
  }

  function makeSlidesDoc() {
    const slides = [
      {
        layout: 'cover',
        theme: 'ocean',
        kicker: 'YUSEASEEKER OS · 2026',
        title: '2026 年度工作汇报',
        subtitle: '产品与运营团队'
      },
      {
        layout: 'content',
        theme: 'aurora',
        kicker: '01 / 概述',
        title: '年度目标回顾',
        subtitle: '',
        bullets: [
          '完成核心产品迭代与上线',
          '拓展三个新业务渠道',
          '客户满意度提升至 92%',
          '团队规模稳步增长'
        ]
      },
      {
        layout: 'quote',
        theme: 'midnight',
        kicker: '关键结论',
        title: '稳定交付，\n持续改进。',
        subtitle: '—— 年度总结'
      },
      {
        layout: 'content',
        theme: 'ocean',
        kicker: '02 / 计划',
        title: '下一阶段重点',
        subtitle: '',
        bullets: [
          '优化产品体验与性能',
          '加强数据安全与备份',
          '完善内部协作流程',
          '推进自动化工具建设'
        ]
      },
      {
        layout: 'cover',
        theme: 'ember',
        kicker: '谢谢',
        title: '感谢观看',
        subtitle: '欲海星辰 OS'
      }
    ];
    return {
      id: uid('slides'),
      type: 'slides',
      name: '2026 年度工作汇报',
      content: { slides },
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 9,
      updated: Date.now() - 1000 * 60 * 60 * 26
    };
  }

  function seed() {
    const docs = [makeWriterDoc(), makeSheetDoc(), makeSlidesDoc()];
    files = docs;
    storage.set(FS_KEY, files);
  }

  function ensure() {
    if (files) return;
    files = storage.get(FS_KEY, null);
    if (!Array.isArray(files)) {
      seed();
    }
  }

  function persist() {
    storage.set(FS_KEY, files);
    YOS.emit('files:changed', files);
  }

  const fs = {
    all() {
      ensure();
      return files.slice();
    },
    get(id) {
      ensure();
      return files.find((f) => f.id === id) || null;
    },
    byType(type) {
      ensure();
      return files.filter((f) => f.type === type).sort((a, b) => b.updated - a.updated);
    },
    create(type, name, content) {
      ensure();
      const doc = {
        id: uid(type.slice(0, 3)),
        type,
        name: name || '未命名',
        content: content == null ? '' : content,
        createdAt: Date.now(),
        updated: Date.now()
      };
      files.unshift(doc);
      persist();
      return doc;
    },
    save(id, patch) {
      ensure();
      const doc = files.find((f) => f.id === id);
      if (!doc) return null;
      Object.assign(doc, patch || {});
      doc.updated = Date.now();
      persist();
      return doc;
    },
    touch(id) {
      ensure();
      const doc = files.find((f) => f.id === id);
      if (!doc) return;
      doc.updated = Date.now();
      storage.set(FS_KEY, files);
    },
    remove(id) {
      ensure();
      files = files.filter((f) => f.id !== id);
      persist();
    },
    duplicate(id) {
      ensure();
      const doc = files.find((f) => f.id === id);
      if (!doc) return null;
      const copy = JSON.parse(JSON.stringify(doc));
      copy.id = uid(doc.type.slice(0, 3));
      copy.name = doc.name + ' 副本';
      copy.createdAt = Date.now();
      copy.updated = Date.now();
      files.unshift(copy);
      persist();
      return copy;
    },
    last(type) {
      const map = storage.get(LAST_KEY, {});
      return map[type] || null;
    },
    setLast(type, id) {
      const map = storage.get(LAST_KEY, {});
      map[type] = id;
      storage.set(LAST_KEY, map);
    },
    ensureSeed() {
      ensure();
    },
    reset() {
      files = null;
      storage.remove(FS_KEY);
      seed();
    },
    stats() {
      ensure();
      const bytes = new Blob([JSON.stringify(files)]).size;
      return { count: files.length, bytes };
    }
  };

  YOS.fs = fs;
  YOS.storage = storage;
  YOS.uid = uid;
  fs.ensureSeed();
})();
