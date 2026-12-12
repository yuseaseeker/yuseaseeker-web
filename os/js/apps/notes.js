/* =========================================================
   欲海星辰 OS · Notes
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const NOTES_KEY = 'yos.notes.v1';
  const COLORS = ['cream', 'rose', 'mint', 'sky', 'lilac'];

  function seedNotes() {
    return [
      {
        id: YOS.uid('note'),
        title: '待办事项',
        content: '1. 回复客户邮件\n2. 准备周会材料\n3. 更新项目进度表',
        color: 'lilac', pinned: true, updated: Date.now() - 1000 * 60 * 42
      },
      {
        id: YOS.uid('note'),
        title: '本周三件事',
        content: '· 完成季度报告初稿\n· 确认设计稿版本\n· 周五前提交演示文件',
        color: 'cream', pinned: false, updated: Date.now() - 1000 * 60 * 60 * 5
      },
      {
        id: YOS.uid('note'),
        title: '笔记',
        content: '这是一条示例便签。\n点击文字即可编辑，内容会自动保存在本机。',
        color: 'mint', pinned: false, updated: Date.now() - 1000 * 60 * 60 * 28
      }
    ];
  }

  YOS.registerApp({
    id: 'notes',
    name: '便签',
    en: 'Notes',
    icon: 'notes',
    colors: ['#e8c547', '#b8901a'],
    category: '创作',
    description: '记录便签和想法',
    width: 960,
    height: 680,
    minWidth: 640,
    minHeight: 420,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('notes-host');
      let notes = YOS.storage.get(NOTES_KEY, null);
      if (!Array.isArray(notes)) { notes = seedNotes(); YOS.storage.set(NOTES_KEY, notes); }
      let query = '';
      let saveTimer = null;

      body.innerHTML = `
        <div class="notes-shell">
          <div class="notes-head">
            <div class="notes-title">
              <span class="notes-overline">便签</span>
              <h1>便签</h1>
              <p>记录想法、待办和临时内容。</p>
            </div>
            <div class="notes-actions">
              <label class="notes-search">${YOS.icon('search')}<input type="text" placeholder="寻找一页便签…"></label>
              <button class="btn btn-primary notes-new">${YOS.icon('plus')}<span>新建便签</span></button>
            </div>
          </div>
          <div class="notes-meta">
            <span><span class="status-dot"></span> <span class="notes-count">0</span> 页便签 · 本地保存</span>
            <span class="notes-hint">${YOS.icon('edit')} 点击文字即可编辑</span>
          </div>
          <div class="notes-board"></div>
        </div>`;

      const board = body.querySelector('.notes-board');

      function save() {
        YOS.storage.set(NOTES_KEY, notes);
      }

      const queueSave = YOS.debounce(save, 350);

      function sortedNotes() {
        return notes.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.updated - a.updated);
      }

      function render() {
        const filtered = sortedNotes().filter((n) => {
          if (!query) return true;
          return (n.title + ' ' + n.content).toLowerCase().includes(query.toLowerCase());
        });
        body.querySelector('.notes-count').textContent = notes.length;
        if (!filtered.length) {
          board.innerHTML = `<div class="notes-empty">
            <div class="notes-empty-icon">${YOS.icon('sparkle')}</div>
            <h3>${query ? '没有找到这束光' : '便签板还是空的'}</h3>
            <p>${query ? '换一个词试试。' : '新建一页便签，接住下一个念头。'}</p>
          </div>`;
          return;
        }
        board.innerHTML = filtered.map((n) => `
          <article class="note-card note-${n.color || 'cream'} ${n.pinned ? 'is-pinned' : ''}" data-id="${n.id}">
            <div class="note-top">
              <span class="note-date">${YOS.relativeTime(n.updated)}</span>
              <div class="note-tools">
                <button class="note-tool" data-note-action="pin" title="${n.pinned ? '取消置顶' : '置顶'}">${YOS.icon('bookmark')}</button>
                <button class="note-tool" data-note-action="delete" title="删除便签">${YOS.icon('trash')}</button>
              </div>
            </div>
            <input class="note-title" value="${YOS.escapeHTML(n.title)}" placeholder="无题" spellcheck="false">
            <div class="note-body" contenteditable="plaintext-only" spellcheck="false" data-placeholder="写点什么…">${YOS.escapeHTML(n.content)}</div>
            <div class="note-bottom">
              <span class="note-brand">YOS NOTE</span>
              <div class="note-colors">
                ${COLORS.map((c) => `<button class="color-dot dot-${c} ${c === (n.color || 'cream') ? 'is-active' : ''}" data-color="${c}" title="${c}"></button>`).join('')}
              </div>
            </div>
          </article>`).join('');

        board.querySelectorAll('.note-card').forEach((card) => {
          const id = card.dataset.id;
          const note = notes.find((n) => n.id === id);
          if (!note) return;
          const title = card.querySelector('.note-title');
          const noteBody = card.querySelector('.note-body');

          title.addEventListener('input', () => {
            note.title = title.value;
            note.updated = Date.now();
            queueSave();
          });
          noteBody.addEventListener('input', () => {
            note.content = noteBody.innerText.replace(/\u00a0/g, ' ');
            note.updated = Date.now();
            queueSave();
          });
          card.querySelectorAll('[data-color]').forEach((dot) => {
            dot.addEventListener('click', () => {
              note.color = dot.dataset.color;
              note.updated = Date.now();
              save();
              render();
            });
          });
          card.querySelector('[data-note-action="pin"]').addEventListener('click', () => {
            note.pinned = !note.pinned;
            note.updated = Date.now();
            save();
            render();
          });
          card.querySelector('[data-note-action="delete"]').addEventListener('click', async () => {
            const ok = await YOS.confirm({ title: '撕下这页便签？', message: '“' + YOS.escapeHTML(note.title || '无题') + '”将被永久删除。', confirmText: '删除', cancelText: '保留', tone: 'danger' });
            if (!ok) return;
            notes = notes.filter((n) => n.id !== id);
            save();
            render();
            YOS.toast('便签已撕下', { icon: 'trash' });
          });
        });
      }

      body.querySelector('.notes-new').addEventListener('click', () => {
        const note = { id: YOS.uid('note'), title: '', content: '', color: COLORS[notes.length % COLORS.length], pinned: false, updated: Date.now() };
        notes.unshift(note);
        save();
        render();
        const card = board.querySelector('.note-card[data-id="' + note.id + '"]');
        if (card) {
          const input = card.querySelector('.note-title');
          input.focus();
        }
      });

      body.querySelector('.notes-search input').addEventListener('input', (e) => {
        query = e.target.value.trim();
        render();
      });

      const off = YOS.on('files:changed', () => { /* notes are independent */ });
      render();

      return {
        destroy() {
          off();
          save();
        }
      };
    }
  });
})();
