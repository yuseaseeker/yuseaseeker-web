/* =========================================================
   欲海星辰 OS · Files
   ========================================================= */
(function () {
  const YOS = window.YOS;

  function stripHTML(html) {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function defaultName(type) {
    return type === 'writer' ? '未命名文档' : type === 'sheets' ? '未命名表格' : type === 'text' ? '未命名文本' : '未命名演示';
  }

  function blankContent(type) {
    if (type === 'text') return '';
    if (type === 'writer') return '<p><br></p>';
    if (type === 'sheets') return { cells: {}, formats: {}, colWidths: {} };
    return { slides: [{ layout: 'cover', theme: 'ocean', kicker: 'YUSEASEEKER OS', title: '未命名演示', subtitle: '单击编辑标题' }] };
  }

  YOS.registerApp({
    id: 'files',
    name: '文件',
    en: 'Files',
    icon: 'files',
    colors: ['#ffd166', '#ff8a5c'],
    category: '系统',
    description: '浏览和管理文件',
    width: 1080,
    height: 700,
    minWidth: 720,
    minHeight: 460,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('files-host');
      let view = 'all';
      let query = '';
      let sort = 'updated';
      let layout = 'grid';
      let selectedId = null;
      let newMenuOpen = false;

      const meta = {
        all: { label: '我的文件', overline: '本地文件' },
        recent: { label: '最近使用', overline: '最近修改的文件' },
        writer: { label: '文档', overline: 'DOCUMENTS' },
        sheets: { label: '表格', overline: 'SPREADSHEETS' },
        slides: { label: '演示', overline: 'PRESENTATIONS' },
        text: { label: '文本', overline: 'PLAIN TEXT' }
      };

      body.innerHTML = `
        <div class="files-shell">
          <aside class="files-sidebar">
            <div class="files-brand">
              <span class="files-brand-logo">${YOS.logo(30)}</span>
              <span><strong>文件</strong><small>YUSEASEEKER OS</small></span>
            </div>
            <nav class="files-nav">
              <button class="files-nav-item is-active" data-view="all">${YOS.icon('grid')}<span>我的文件</span><span class="nav-count all-count"></span></button>
              <button class="files-nav-item" data-view="recent">${YOS.icon('refresh')}<span>最近使用</span></button>
              <div class="files-nav-label">文件夹</div>
              <button class="files-nav-item" data-view="writer">${YOS.icon('writer')}<span>文档</span><span class="nav-count writer-count"></span></button>
              <button class="files-nav-item" data-view="sheets">${YOS.icon('sheets')}<span>表格</span><span class="nav-count sheets-count"></span></button>
              <button class="files-nav-item" data-view="slides">${YOS.icon('slides')}<span>演示</span><span class="nav-count slides-count"></span></button>
              <button class="files-nav-item" data-view="text">${YOS.icon('notes')}<span>文本</span><span class="nav-count text-count"></span></button>
            </nav>
            <div class="files-storage">
              <div class="storage-head"><span>本地存储</span><span class="storage-pct">2%</span></div>
              <div class="storage-bar"><span></span></div>
              <div class="storage-meta"><span class="storage-used">0 KB</span><span>/ 1 GB</span></div>
            </div>
            <div class="files-user">
              <span class="files-avatar">${YOS.escapeHTML((YOS.prefs.username || 'A').trim().slice(0, 1).toUpperCase())}</span>
              <span><strong>${YOS.escapeHTML(YOS.prefs.username)}</strong><small>本地账户</small></span>
              <span class="sync-dot" title="已同步"></span>
            </div>
          </aside>

          <main class="files-main">
            <header class="files-header">
              <div class="files-heading">
                <span class="files-overline">${meta.all.overline}</span>
                <h1>我的文件</h1>
                <p>管理本地文档、表格、演示和 TXT 文本。</p>
              </div>
              <div class="files-head-actions">
                <label class="files-search">
                  ${YOS.icon('search')}
                  <input type="text" placeholder="搜索文件" aria-label="搜索文件">
                </label>
                <div class="new-file-wrap">
                  <button class="btn btn-primary files-new-btn">${YOS.icon('plus')}<span>新建</span></button>
                  <div class="new-file-menu" hidden>
                    <button data-new="writer"><span class="new-icon writer">${YOS.icon('writer')}</span><span><strong>新建文档</strong><small>创建空白文档</small></span></button>
                    <button data-new="sheets"><span class="new-icon sheets">${YOS.icon('sheets')}</span><span><strong>新建表格</strong><small>创建空白表格</small></span></button>
                    <button data-new="slides"><span class="new-icon slides">${YOS.icon('slides')}</span><span><strong>新建演示</strong><small>创建空白演示</small></span></button>
                    <button data-new="text"><span class="new-icon text">${YOS.icon('notes')}</span><span><strong>新建文本 (TXT)</strong><small>创建纯文本文件</small></span></button>
                  </div>
                </div>
              </div>
            </header>

            <div class="files-toolbar">
              <div class="files-crumb"><span>文件</span>${YOS.icon('chevronRight')}<strong class="crumb-current">我的文件</strong><span class="files-count"></span></div>
              <div class="files-toolbar-right">
                <select class="files-sort" aria-label="排序">
                  <option value="updated">最近编辑</option>
                  <option value="name">文件名称</option>
                  <option value="created">创建时间</option>
                </select>
                <div class="view-toggle">
                  <button class="view-btn is-active" data-layout="grid" title="网格视图">${YOS.icon('grid')}</button>
                  <button class="view-btn" data-layout="list" title="列表视图">${YOS.icon('list')}</button>
                </div>
              </div>
            </div>

            <div class="files-content">
              <div class="files-grid"></div>
            </div>

            <footer class="files-status">
              <span><span class="status-dot"></span> 本地文件 · 自动保存</span>
              <span class="files-status-info">选择文件后可重命名、复制或删除</span>
            </footer>
          </main>
        </div>`;

      const grid = body.querySelector('.files-grid');
      const search = body.querySelector('.files-search input');
      const newMenu = body.querySelector('.new-file-menu');
      const newBtn = body.querySelector('.files-new-btn');
      const content = body.querySelector('.files-content');

      function docsForView() {
        let docs = YOS.fs.all();
        if (view === 'recent') docs = docs.slice().sort((a, b) => b.updated - a.updated).slice(0, 8);
        else if (['writer', 'sheets', 'slides'].includes(view)) docs = docs.filter((d) => d.type === view);
        if (query) {
          const q = query.toLowerCase();
          docs = docs.filter((d) => (d.name || '').toLowerCase().includes(q) || (typeof d.content === 'string' ? stripHTML(d.content) : '').toLowerCase().includes(q));
        }
        if (sort === 'name') docs.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'zh-CN'));
        else if (sort === 'created') docs.sort((a, b) => b.createdAt - a.createdAt);
        else docs.sort((a, b) => b.updated - a.updated);
        return docs;
      }

      function previewFor(doc) {
        const type = doc.type;
        if (type === 'writer') {
          const plain = stripHTML(doc.content).slice(0, 180);
          return `<div class="file-preview preview-writer">
            <div class="preview-paper">
              <span class="preview-overline">YUSEASEEKER DOCUMENT</span>
              <strong>${YOS.escapeHTML(doc.name)}</strong>
              <span class="preview-line w90"></span><span class="preview-line w84"></span><span class="preview-line w72"></span>
              <span class="preview-snippet">${YOS.escapeHTML(plain.slice(0, 72) || '空白文档')}</span>
            </div>
          </div>`;
        }
        if (type === 'text') {
          const plain = String(doc.content || '').slice(0, 180);
          return `<div class="file-preview preview-text">
            <div class="preview-paper">
              <span class="preview-overline">YUSEASEEKER PLAIN TEXT</span>
              <strong>${YOS.escapeHTML(doc.name)}</strong>
              <span class="preview-line w90"></span><span class="preview-line w84"></span><span class="preview-line w72"></span>
              <span class="preview-snippet">${YOS.escapeHTML(plain || '空白文本')}</span>
            </div>
          </div>`;
        }
        if (type === 'sheets') {
          const cells = doc.content && doc.content.cells ? doc.content.cells : {};
          const keys = ['A1', 'B3', 'C3', 'D3', 'A4', 'B4', 'C4', 'D4', 'A5', 'B5', 'C5', 'D5'];
          return `<div class="file-preview preview-sheets">
            <div class="preview-sheet-grid">
              ${keys.map((k, i) => `<span class="${i < 4 ? 'head' : ''}">${YOS.escapeHTML(String(cells[k] == null ? '' : cells[k]).slice(0, 10))}</span>`).join('')}
            </div>
            <span class="preview-formula">fx =SUM(C4:C8)</span>
          </div>`;
        }
        const slide = doc.content && doc.content.slides ? doc.content.slides[0] : null;
        return `<div class="file-preview preview-slides theme-${(slide && slide.theme) || 'aurora'}">
          <div class="preview-slide-stars"></div>
          <span class="preview-slide-kicker">${YOS.escapeHTML((slide && slide.kicker) || 'YUSEASEEKER · PRESENTATION')}</span>
          <strong>${YOS.escapeHTML((slide && slide.title) || doc.name)}</strong>
          <span class="preview-slide-sub">${YOS.escapeHTML((slide && slide.subtitle) || '')}</span>
          <div class="preview-slide-foot"><span>YUSEASEEKER OS</span><span>01</span></div>
        </div>`;
      }

      function render() {
        const docs = docsForView();
        const m = meta[view] || meta.all;
        body.querySelector('.files-overline').textContent = m.overline;
        body.querySelector('.files-heading h1').textContent = m.label;
        body.querySelector('.crumb-current').textContent = m.label;
        body.querySelector('.files-count').textContent = docs.length + ' 项';
        body.querySelectorAll('.files-nav-item').forEach((b) => b.classList.toggle('is-active', b.dataset.view === view));
        body.querySelector('.all-count').textContent = YOS.fs.all().length;
        body.querySelector('.writer-count').textContent = YOS.fs.byType('writer').length;
        body.querySelector('.sheets-count').textContent = YOS.fs.byType('sheets').length;
        body.querySelector('.slides-count').textContent = YOS.fs.byType('slides').length;
        body.querySelector('.text-count').textContent = YOS.fs.byType('text').length;
        const stats = YOS.fs.stats();
        body.querySelector('.storage-used').textContent = YOS.formatBytes(stats.bytes);
        const pct = Math.min(100, Math.max(2, Math.round(stats.bytes / (1024 * 1024 * 1024) * 100)));
        body.querySelector('.storage-pct').textContent = pct + '%';
        body.querySelector('.storage-bar span').style.width = Math.max(2, pct) + '%';
        body.querySelector('.files-grid').classList.toggle('is-list', layout === 'list');
        body.querySelector('[data-layout="grid"]').classList.toggle('is-active', layout === 'grid');
        body.querySelector('[data-layout="list"]').classList.toggle('is-active', layout === 'list');

        if (!docs.length) {
          grid.innerHTML = `<div class="files-empty">
            <div class="empty-orbit">${YOS.icon('sparkle')}</div>
            <h3>${query ? '没有找到文件' : '这里还没有文件'}</h3>
            <p>${query ? '请尝试其他关键词。' : '点击“新建”创建第一个文档。'}</p>
            ${query ? '' : '<button class="btn btn-primary" data-empty-new>新建一份文件</button>'}
          </div>`;
          grid.querySelector('[data-empty-new]')?.addEventListener('click', () => newMenu.hidden = false);
          return;
        }

        grid.innerHTML = docs.map((doc) => {
          const m = YOS.fileMeta(doc.type);
          const active = doc.id === selectedId;
          const snippet = doc.type === 'text' ? (String(doc.content || '').slice(0, 90) || '空白文本') : doc.type === 'writer' ? stripHTML(doc.content).slice(0, 90) : doc.type === 'sheets' ? '数据工作台 · 公式已就绪' : ((doc.content && doc.content.slides) ? doc.content.slides.length + ' 页幻灯片' : '演示画布');
          return `<article class="file-card ${active ? 'is-selected' : ''}" data-id="${doc.id}" tabindex="0">
            ${previewFor(doc)}
            <div class="file-card-body">
              <div class="file-card-title"><span class="file-type-dot" style="--dot:${m.color}"></span><strong>${YOS.escapeHTML(doc.name)}</strong></div>
              <div class="file-card-meta"><span>${m.name}</span><span class="meta-dot"></span><span>${YOS.relativeTime(doc.updated)}</span></div>
              <p class="file-card-snippet">${YOS.escapeHTML(snippet)}</p>
            </div>
            <div class="file-card-actions">
              <button data-file-action="open" title="打开">${YOS.icon('arrowRight')}</button>
              <button data-file-action="rename" title="重命名">${YOS.icon('type')}</button>
              <button data-file-action="duplicate" title="复制">${YOS.icon('duplicate')}</button>
              <button data-file-action="delete" title="删除">${YOS.icon('trash')}</button>
            </div>
          </article>`;
        }).join('');

        grid.querySelectorAll('.file-card').forEach((card) => {
          card.addEventListener('click', (e) => {
            if (e.target.closest('[data-file-action]')) return;
            selectedId = card.dataset.id;
            grid.querySelectorAll('.file-card').forEach((c) => c.classList.toggle('is-selected', c === card));
          });
          card.addEventListener('dblclick', (e) => {
            if (e.target.closest('[data-file-action]')) return;
            openDoc(card.dataset.id);
          });
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') openDoc(card.dataset.id);
            if (e.key === 'Delete') removeDoc(card.dataset.id);
            if (e.key === 'F2') renameDoc(card.dataset.id);
          });
          card.querySelector('[data-file-action="open"]').addEventListener('click', (e) => { e.stopPropagation(); openDoc(card.dataset.id); });
          card.querySelector('[data-file-action="rename"]').addEventListener('click', (e) => { e.stopPropagation(); renameDoc(card.dataset.id); });
          card.querySelector('[data-file-action="duplicate"]').addEventListener('click', (e) => { e.stopPropagation(); duplicateDoc(card.dataset.id); });
          card.querySelector('[data-file-action="delete"]').addEventListener('click', (e) => { e.stopPropagation(); removeDoc(card.dataset.id); });
        });
      }

      function openDoc(id) {
        const doc = YOS.fs.get(id);
        if (!doc) return;
        YOS.openFile(doc);
      }

      async function renameDoc(id) {
        const doc = YOS.fs.get(id);
        if (!doc) return;
        const name = await YOS.prompt({ title: '重命名', message: '为这份作品取一个新名字。', value: doc.name, confirmText: '重命名', placeholder: '文件名称' });
        if (!name) return;
        YOS.fs.save(id, { name });
        render();
        YOS.toast('已重命名', { icon: 'check' });
      }

      function duplicateDoc(id) {
        const copy = YOS.fs.duplicate(id);
        if (!copy) return;
        selectedId = copy.id;
        render();
        YOS.toast('已创建副本', { icon: 'duplicate' });
      }

      async function removeDoc(id) {
        const doc = YOS.fs.get(id);
        if (!doc) return;
        const ok = await YOS.confirm({ title: '删除文件？', message: '“' + YOS.escapeHTML(doc.name) + '”将被永久删除，此操作无法撤销。', confirmText: '删除', cancelText: '取消', tone: 'danger' });
        if (!ok) return;
        YOS.fs.remove(id);
        if (selectedId === id) selectedId = null;
        render();
        YOS.toast('文件已移除', { icon: 'trash' });
      }

      function createDoc(type) {
        const doc = YOS.fs.create(type, defaultName(type), blankContent(type));
        newMenu.hidden = true;
        render();
        setTimeout(() => YOS.openFile(doc), 60);
      }

      body.querySelectorAll('[data-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          view = btn.dataset.view;
          selectedId = null;
          render();
        });
      });

      search.addEventListener('input', () => { query = search.value.trim(); render(); });
      body.querySelector('.files-sort').addEventListener('change', (e) => { sort = e.target.value; render(); });
      body.querySelectorAll('[data-layout]').forEach((btn) => {
        btn.addEventListener('click', () => { layout = btn.dataset.layout; render(); });
      });

      newBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        newMenu.hidden = !newMenu.hidden;
      });
      newMenu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-new]');
        if (btn) createDoc(btn.dataset.new);
      });
      document.addEventListener('click', closeNewMenu);
      function closeNewMenu(e) {
        if (!newMenu.hidden && !e.target.closest('.new-file-wrap')) newMenu.hidden = true;
      }

      const off = YOS.on('files:changed', render);
      render();

      return {
        destroy() {
          off();
          document.removeEventListener('click', closeNewMenu);
        }
      };
    }
  });
})();
