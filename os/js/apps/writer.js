/* =========================================================
   欲海星辰 OS · Writer
   ========================================================= */
(function () {
  const YOS = window.YOS;

  const BLANK = '<p><br></p>';

  YOS.registerApp({
    id: 'writer',
    name: '文档',
    en: 'Writer',
    icon: 'writer',
    colors: ['#2b7de9', '#154f9c'],
    category: '办公',
    description: '编辑文本文档',
    width: 1100,
    height: 740,
    minWidth: 720,
    minHeight: 480,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('writer-host');
      let docId = null;
      let current = null;
      let dirty = false;
      let saveTimer = null;
      let savedRange = null;

      body.innerHTML = `
        <div class="writer-shell">
          <div class="writer-head">
            <div class="writer-file-actions">
              <button class="mini-btn" data-cmd="new" title="新建文档">${YOS.icon('filePlus')}<span>新建</span></button>
              <button class="mini-btn" data-cmd="open" title="打开文档">${YOS.icon('folderOpen')}<span>打开</span></button>
            </div>
            <div class="writer-title-box">
              <input class="writer-title" value="未命名文档" spellcheck="false" aria-label="文档标题">
              <div class="writer-save-state"><span class="save-dot"></span><span class="save-text">已保存</span></div>
            </div>
            <div class="writer-head-actions">
              <button class="mini-btn icon-only" data-cmd="wordcount" title="字数统计">${YOS.icon('info')}</button>
              <button class="mini-btn export-btn" data-cmd="export" title="导出 Word 文档">${YOS.icon('download')}<span>导出</span></button>
            </div>
          </div>

          <div class="writer-toolbar" role="toolbar" aria-label="文本格式">
            <div class="tool-group">
              <button class="tool-btn" data-cmd="undo" title="撤销 (Ctrl+Z)">${YOS.icon('undo')}</button>
              <button class="tool-btn" data-cmd="redo" title="重做 (Ctrl+Y)">${YOS.icon('redo')}</button>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <select class="tool-select block-select" title="段落样式" aria-label="段落样式">
                <option value="p">正文</option>
                <option value="h1">标题 1</option>
                <option value="h2">标题 2</option>
                <option value="h3">标题 3</option>
                <option value="blockquote">引用</option>
              </select>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <button class="tool-btn" data-cmd="bold" title="加粗 (Ctrl+B)">${YOS.icon('bold')}</button>
              <button class="tool-btn" data-cmd="italic" title="斜体 (Ctrl+I)">${YOS.icon('italic')}</button>
              <button class="tool-btn" data-cmd="underline" title="下划线 (Ctrl+U)">${YOS.icon('underline')}</button>
              <button class="tool-btn" data-cmd="strikeThrough" title="删除线">${YOS.icon('strike')}</button>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group color-group">
              <label class="color-tool" title="文字颜色"><span>A</span><input type="color" value="#2b2840" data-color="fore"></label>
              <label class="color-tool highlight-tool" title="高亮颜色"><span>A</span><input type="color" value="#fff1a8" data-color="back"></label>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <button class="tool-btn" data-cmd="justifyLeft" title="左对齐">${YOS.icon('alignLeft')}</button>
              <button class="tool-btn" data-cmd="justifyCenter" title="居中对齐">${YOS.icon('alignCenter')}</button>
              <button class="tool-btn" data-cmd="justifyRight" title="右对齐">${YOS.icon('alignRight')}</button>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <button class="tool-btn" data-cmd="insertUnorderedList" title="无序列表">${YOS.icon('listUl')}</button>
              <button class="tool-btn" data-cmd="insertOrderedList" title="有序列表">${YOS.icon('listOl')}</button>
              <button class="tool-btn" data-cmd="formatBlockQuote" title="引用">${YOS.icon('quote')}</button>
              <button class="tool-btn" data-cmd="link" title="插入链接">${YOS.icon('link')}</button>
              <button class="tool-btn" data-cmd="hr" title="分隔线">${YOS.icon('minus')}</button>
              <button class="tool-btn" data-cmd="removeFormat" title="清除格式">${YOS.icon('type')}</button>
            </div>
          </div>

          <div class="writer-scroll">
            <div class="paper">
              <div class="paper-overline">
                <span class="paper-brand">${YOS.logo(18)} YUSEASEEKER DOCUMENT</span>
                <span class="paper-page">01</span>
              </div>
              <div class="paper-editor" contenteditable="true" spellcheck="true" data-placeholder="开始输入…"></div>
              <div class="paper-footer">
                <span>欲海星辰 OS</span>
                <span class="paper-footer-line"></span>
                <span>YOS</span>
              </div>
            </div>
          </div>

          <div class="writer-status">
            <span class="status-left"><span class="status-dot"></span> 本地自动保存</span>
            <span class="status-right"><span class="word-count">0 字</span><span class="status-sep"></span><span class="read-time">约 1 分钟阅读</span><span class="status-sep"></span><span class="doc-type">UTF-8</span></span>
          </div>
        </div>`;

      const editor = body.querySelector('.paper-editor');
      const titleInput = body.querySelector('.writer-title');
      const saveText = body.querySelector('.save-text');
      const saveDot = body.querySelector('.save-dot');
      const wordCount = body.querySelector('.word-count');
      const readTime = body.querySelector('.read-time');
      const blockSelect = body.querySelector('.block-select');

      try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* noop */ }

      function setSaveState(state) {
        const el = body.querySelector('.writer-save-state');
        if (state === 'saving') {
          el.classList.add('is-saving');
          saveText.textContent = '保存中…';
          saveDot.style.background = '#ffca7a';
        } else if (state === 'dirty') {
          el.classList.add('is-saving');
          saveText.textContent = '待保存';
          saveDot.style.background = '#ffca7a';
        } else {
          el.classList.remove('is-saving');
          saveText.textContent = '已保存 · ' + YOS.formatTime(new Date());
          saveDot.style.background = '';
        }
      }

      function updateCounts() {
        const text = editor.innerText || '';
        const chars = text.replace(/\s/g, '').length;
        wordCount.textContent = chars.toLocaleString('zh-CN') + ' 字';
        readTime.textContent = '约 ' + Math.max(1, Math.ceil(chars / 350)) + ' 分钟阅读';
      }

      function persist(silent) {
        if (!current) return;
        const isText = current.type === 'text';
        const content = isText ? (editor.innerText || '') : editor.innerHTML;
        current = YOS.fs.save(docId, { name: titleInput.value.trim() || '未命名文档', content });
        YOS.fs.setLast(current.type, docId);
        if (!silent) setSaveState('saved');
        dirty = false;
        ctx.setTitle(titleInput.value.trim() || '未命名文档', isText ? '文本文件' : '文档');
      }

      function queueSave() {
        dirty = true;
        setSaveState('dirty');
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          setSaveState('saving');
          setTimeout(() => persist(), 160);
        }, 600);
      }

      function loadDoc(doc) {
        if (!doc) return;
        if (dirty) persist(true);
        current = doc;
        docId = doc.id;
        const isText = doc.type === 'text';
        titleInput.value = doc.name;
        editor.classList.toggle('as-plaintext', isText);
        if (isText) editor.textContent = typeof doc.content === 'string' ? doc.content : '';
        else editor.innerHTML = typeof doc.content === 'string' ? doc.content : BLANK;
        updateCounts();
        setSaveState('saved');
        ctx.setTitle(doc.name, isText ? '文本文件' : '文档');
        YOS.fs.setLast('writer', doc.id);
        setTimeout(() => editor.focus(), 60);
        body.querySelector('.writer-scroll').scrollTop = 0;
      }

      function newDoc() {
        if (dirty) persist(true);
        const doc = YOS.fs.create('writer', '未命名文档', BLANK);
        loadDoc(doc);
        titleInput.focus();
        titleInput.select();
        YOS.toast('已新建文档', { icon: 'filePlus' });
      }

      function exportDoc() {
        persist(true);
        const title = (titleInput.value.trim() || '未命名文档').replace(/[\\/:*?"<>|]/g, '-');
        const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${YOS.escapeHTML(title)}</title>
          <style>
            @page { margin: 2.4cm; }
            body { font-family: "Segoe UI", "Microsoft YaHei", sans-serif; color:#24222e; line-height:1.9; font-size:16px; }
            h1 { font-family: Georgia, "Songti SC", serif; font-size:34px; line-height:1.3; }
            h2 { font-family: Georgia, "Songti SC", serif; margin-top:34px; }
            blockquote { margin: 26px 0; padding: 4px 22px; border-left:3px solid #7c6cff; color:#55516e; }
            .doc-eyebrow { letter-spacing:.18em; font-size:11px; color:#8a86a3; text-transform:uppercase; }
            .doc-lead { font-size:18px; color:#4b475f; }
            .doc-signature { margin-top:36px; color:#55516e; }
            .doc-signature span { color:#8a86a3; font-size:13px; }
            hr { border:none; border-top:1px solid #e3dfeb; margin:34px 0; }
          </style></head><body>${editor.innerHTML}</body></html>`;
        YOS.download(title + '.doc', html, 'application/msword;charset=utf-8');
        YOS.toast('文档已导出为 Word 文件', { icon: 'download' });
      }

      function restoreSelection() {
        editor.focus();
        if (savedRange) {
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(savedRange);
        }
      }

      function exec(command, value) {
        restoreSelection();
        try {
          if (command === 'formatBlockQuote') document.execCommand('formatBlock', false, 'blockquote');
          else if (command === 'hr') document.execCommand('insertHorizontalRule', false, null);
          else if (command === 'removeFormat') {
            document.execCommand('removeFormat', false, null);
            document.execCommand('formatBlock', false, 'p');
          } else {
            document.execCommand(command, false, value || null);
          }
        } catch (e) { /* noop */ }
        queueSave();
        updateCounts();
      }

      editor.addEventListener('input', () => { queueSave(); updateCounts(); });
      editor.addEventListener('selectionchange', () => { /* handled globally below */ });
      editor.addEventListener('paste', (e) => {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text/plain');
        document.execCommand('insertText', false, text);
      });
      editor.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          document.execCommand('insertText', false, '    ');
          queueSave();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          clearTimeout(saveTimer);
          persist();
          YOS.toast('文档已保存', { icon: 'check' });
        }
      });

      document.addEventListener('selectionchange', onSelection);
      function onSelection() {
        if (!editor.isConnected) { document.removeEventListener('selectionchange', onSelection); return; }
        const sel = window.getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        if (editor.contains(range.commonAncestorContainer)) {
          savedRange = range.cloneRange();
          let node = range.startContainer;
          if (node.nodeType === 3) node = node.parentElement;
          let block = node && node.closest ? node.closest('h1,h2,h3,blockquote,p') : null;
          if (block && editor.contains(block)) {
            const tag = block.tagName.toLowerCase();
            if (['h1', 'h2', 'h3', 'blockquote', 'p'].includes(tag)) blockSelect.value = tag;
          }
        }
      }

      body.querySelector('.writer-toolbar').addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) e.preventDefault();
      });

      body.querySelectorAll('.tool-btn[data-cmd]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const cmd = btn.dataset.cmd;
          if (cmd === 'link') {
            restoreSelection();
            const url = await YOS.prompt({ title: '插入链接', message: '输入一个网址，选中的文字将变成链接。', placeholder: 'https://', confirmText: '插入' });
            if (url) {
              restoreSelection();
              const sel = window.getSelection();
              if (!sel.toString()) document.execCommand('insertText', false, url);
              document.execCommand('createLink', false, /^https?:\/\//.test(url) ? url : 'https://' + url);
              queueSave();
            }
            return;
          }
          exec(cmd);
        });
      });

      body.querySelectorAll('.tool-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          body.querySelectorAll('.tool-btn').forEach((b) => b.classList.remove('is-active'));
          const cmd = btn.dataset.cmd;
          if (['bold', 'italic', 'underline', 'strikeThrough', 'justifyLeft', 'justifyCenter', 'justifyRight', 'insertUnorderedList', 'insertOrderedList'].includes(cmd)) {
            if (document.queryCommandState(cmd)) btn.classList.add('is-active');
          }
        });
      });

      blockSelect.addEventListener('change', () => exec('formatBlock', blockSelect.value));

      body.querySelectorAll('.color-tool input').forEach((input) => {
        input.addEventListener('input', () => {
          exec(input.dataset.color === 'fore' ? 'foreColor' : 'hiliteColor', input.value);
        });
      });

      body.querySelectorAll('[data-cmd="new"]').forEach((b) => b.addEventListener('click', newDoc));
      body.querySelectorAll('[data-cmd="open"]').forEach((b) => b.addEventListener('click', async () => {
        if (dirty) persist(true);
        const doc = await YOS.pickFile({ type: 'writer', title: '打开文档' });
        if (doc) loadDoc(doc);
      }));
      body.querySelectorAll('[data-cmd="export"]').forEach((b) => b.addEventListener('click', exportDoc));
      body.querySelector('[data-cmd="wordcount"]').addEventListener('click', () => {
        const text = editor.innerText || '';
        const chars = text.replace(/\s/g, '').length;
        const words = (text.match(/[A-Za-z0-9]+/g) || []).length;
        YOS.confirm({
          title: '文档统计',
          message: `字符（不含空格）：<strong>${chars.toLocaleString()}</strong><br>英文单词：<strong>${words.toLocaleString()}</strong><br>段落：<strong>${editor.querySelectorAll('p,h1,h2,h3,li,blockquote').length}</strong><br><br><span class="dialog-soft">预计阅读 ${Math.max(1, Math.ceil(chars / 350))} 分钟</span>`,
          confirmText: '知道了',
          cancelText: '关闭'
        });
      });

      titleInput.addEventListener('input', queueSave);
      titleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); editor.focus(); }
      });

      const startId = ctx.options && ctx.options.fileId;
      let startDoc = startId ? YOS.fs.get(startId) : null;
      if (!startDoc) {
        const lastId = YOS.fs.last('writer');
        startDoc = lastId ? YOS.fs.get(lastId) : null;
      }
      if (!startDoc) {
        startDoc = YOS.fs.byType('writer')[0] || YOS.fs.create('writer', '未命名文档', BLANK);
      }
      loadDoc(startDoc);
      setTimeout(updateCounts, 40);

      return {
        openOptions(opts) {
          if (opts && opts.fileId) {
            const doc = YOS.fs.get(opts.fileId);
            if (doc) loadDoc(doc);
          }
        },
        destroy() {
          clearTimeout(saveTimer);
          if (dirty) persist(true);
          document.removeEventListener('selectionchange', onSelection);
        }
      };
    }
  });
})();
