/* =========================================================
   欲海星辰 OS · Slides
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const THEMES = [
    { id: 'aurora', name: '极光' },
    { id: 'ocean', name: '深海' },
    { id: 'ember', name: '余烬' },
    { id: 'midnight', name: '午夜' },
    { id: 'porcelain', name: '白瓷' }
  ];

  function text(value) {
    return YOS.escapeHTML(value == null ? '' : value);
  }

  function slideMarkup(slide, index, editable, className) {
    const s = slide || {};
    const layout = s.layout || 'cover';
    const theme = s.theme || 'aurora';
    const e = editable ? ' contenteditable="plaintext-only" spellcheck="false"' : '';
    const field = (name) => editable ? ' data-field="' + name + '"' : '';
    let body = '';

    if (layout === 'quote') {
      body = `
        <div class="slide-quote-mark">“</div>
        <div class="slide-body slide-body-quote">
          <div class="slide-kicker"><span class="kicker-line"></span><span${e}${field('kicker')}>${text(s.kicker)}</span></div>
          <h1 class="slide-quote-title"${e}${field('title')}>${text(s.title)}</h1>
          <p class="slide-attribution"${e}${field('subtitle')}>${text(s.subtitle)}</p>
        </div>`;
    } else if (layout === 'content') {
      const bullets = (s.bullets || []).map((b, i) =>
        `<li><span class="bullet-glow"></span><span class="bullet-text"${e} data-field="bullet" data-index="${i}">${text(b)}</span></li>`
      ).join('');
      body = `
        <div class="slide-body slide-body-content">
          <div class="slide-kicker"><span class="kicker-line"></span><span${e}${field('kicker')}>${text(s.kicker)}</span></div>
          <h1 class="slide-title-content"${e}${field('title')}>${text(s.title)}</h1>
          <ul class="slide-bullets">${bullets}</ul>
        </div>
        <div class="slide-art slide-art-content">
          <div class="art-ring ring-one"></div>
          <div class="art-ring ring-two"></div>
          <div class="art-star star-one"></div>
          <div class="art-star star-two"></div>
          <div class="art-orbit"></div>
        </div>`;
    } else {
      body = `
        <div class="slide-body slide-body-cover">
          <div class="slide-kicker"><span class="kicker-line"></span><span${e}${field('kicker')}>${text(s.kicker)}</span></div>
          <h1 class="slide-title-cover"${e}${field('title')}>${text(s.title)}</h1>
          <p class="slide-subtitle"${e}${field('subtitle')}>${text(s.subtitle)}</p>
          <div class="slide-signature"><span></span>YUSEASEEKER · 欲海星辰<span class="sig-year">2026</span></div>
        </div>
        <div class="slide-art slide-art-cover">
          <div class="cover-orb"></div>
          <div class="cover-ring"></div>
          <div class="cover-star"></div>
          <div class="cover-line"></div>
        </div>`;
    }

    return `<div class="slide slide-theme-${theme} slide-layout-${layout} ${className || ''}" data-slide-index="${index}">
      <div class="slide-stars"></div>
      <div class="slide-grid"></div>
      ${body}
      <div class="slide-foot">
        <span class="slide-foot-brand">YUSEASEEKER OS</span>
        <span class="slide-page">${String(index + 1).padStart(2, '0')}</span>
      </div>
    </div>`;
  }

  function blankDeck(name) {
    return {
      slides: [{
        layout: 'cover',
        theme: 'ocean',
        kicker: 'YUSEASEEKER OS',
        title: name || '未命名演示',
        subtitle: '单击编辑标题'
      }]
    };
  }

  YOS.registerApp({
    id: 'slides',
    name: '演示',
    en: 'Slides',
    icon: 'slides',
    colors: ['#d9592b', '#9c3a15'],
    category: '办公',
    description: '制作演示文稿',
    width: 1240,
    height: 790,
    minWidth: 900,
    minHeight: 560,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('slides-host');
      let docId = null;
      let current = null;
      let slides = [];
      let currentIndex = 0;
      let saveTimer = null;
      let dirty = false;
      let presentCleanup = null;

      body.innerHTML = `
        <div class="slides-shell">
          <div class="slides-head">
            <div class="slides-file-actions">
              <button class="mini-btn" data-cmd="new" title="新建演示">${YOS.icon('filePlus')}<span>新建</span></button>
              <button class="mini-btn" data-cmd="open" title="打开演示">${YOS.icon('folderOpen')}<span>打开</span></button>
            </div>
            <div class="slides-title-box">
              <input class="slides-title" value="未命名演示" spellcheck="false" aria-label="演示标题">
              <div class="slides-save-state"><span class="save-dot"></span><span class="save-text">已保存</span></div>
            </div>
            <div class="slides-head-actions">
              <button class="mini-btn icon-only" data-cmd="delete" title="删除当前页">${YOS.icon('trash')}</button>
              <button class="mini-btn present-btn" data-cmd="present">${YOS.icon('present')}<span>放映</span></button>
            </div>
          </div>

          <div class="slides-main">
            <aside class="slides-rail">
              <div class="rail-head"><span>幻灯片</span><span class="slide-total">1</span></div>
              <div class="slide-thumbs"></div>
              <button class="add-slide-btn" data-cmd="add">${YOS.icon('plus')}<span>新建幻灯片</span></button>
            </aside>

            <section class="slide-workspace">
              <div class="slide-canvas">
                <div class="slide-holder"></div>
                <div class="slide-hint">${YOS.icon('sparkle')} 点击文字即可直接编辑</div>
              </div>
              <div class="slide-stagebar">
                <button class="stage-btn" data-cmd="prev" title="上一页">${YOS.icon('chevronLeft')}</button>
                <span class="stage-counter"><strong>1</strong> / <span class="stage-total">1</span></span>
                <button class="stage-btn" data-cmd="next" title="下一页">${YOS.icon('chevronRight')}</button>
              </div>
            </section>

            <aside class="slides-inspector">
              <div class="inspector-section">
                <div class="inspector-label">版式</div>
                <div class="layout-grid">
                  <button data-layout="cover" class="layout-choice"><span class="layout-icon layout-cover"><i></i><i></i></span><span>封面</span></button>
                  <button data-layout="content" class="layout-choice"><span class="layout-icon layout-content"><i></i><i></i><i></i></span><span>要点</span></button>
                  <button data-layout="quote" class="layout-choice"><span class="layout-icon layout-quote">“</span><span>引言</span></button>
                </div>
              </div>
              <div class="inspector-section">
                <div class="inspector-label">主题</div>
                <div class="theme-grid">
                  ${THEMES.map((t) => `<button class="theme-swatch theme-swatch-${t.id}" data-theme="${t.id}" title="${t.name}"><span>${t.name}</span></button>`).join('')}
                </div>
              </div>
              <div class="inspector-section bullet-tools">
                <div class="inspector-label">要点</div>
                <button class="inspector-action" data-cmd="add-bullet">${YOS.icon('plus')} 添加要点</button>
                <button class="inspector-action" data-cmd="remove-bullet">${YOS.icon('minus')} 删除末项</button>
              </div>
              <div class="inspector-section">
                <div class="inspector-label">排序</div>
                <div class="inspector-action-row">
                  <button class="inspector-action" data-cmd="move-up">${YOS.icon('chevronUp')} 上移</button>
                  <button class="inspector-action" data-cmd="move-down">${YOS.icon('chevronDown')} 下移</button>
                </div>
              </div>
              <div class="inspector-tip">${YOS.icon('info')} 放映时使用方向键切换</div>
            </aside>
          </div>

          <div class="slides-status">
            <span class="slides-status-left"><span class="status-dot"></span> 设计画布</span>
            <span class="slides-status-right"><span class="slide-status-label">第 1 页</span><span class="status-sep"></span><span>16 : 9 · 本地自动保存</span></span>
          </div>
        </div>`;

      const titleInput = body.querySelector('.slides-title');
      const thumbsEl = body.querySelector('.slide-thumbs');
      const holder = body.querySelector('.slide-holder');
      const saveText = body.querySelector('.save-text');
      const saveDot = body.querySelector('.save-dot');

      function setSaveState(state) {
        const wrap = body.querySelector('.slides-save-state');
        if (state === 'saved') {
          wrap.classList.remove('is-saving');
          saveText.textContent = '已保存 · ' + YOS.formatTime(new Date());
          saveDot.style.background = '';
        } else {
          wrap.classList.add('is-saving');
          saveText.textContent = state === 'saving' ? '保存中…' : '待保存';
          saveDot.style.background = '#ffca7a';
        }
      }

      function persist(silent) {
        if (!current) return;
        current = YOS.fs.save(docId, {
          name: titleInput.value.trim() || '未命名演示',
          content: { slides: JSON.parse(JSON.stringify(slides)) }
        });
        YOS.fs.setLast('slides', docId);
        dirty = false;
        if (!silent) setSaveState('saved');
        ctx.setTitle(titleInput.value.trim() || '未命名演示', '演示');
      }

      function queueSave() {
        dirty = true;
        setSaveState('dirty');
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          setSaveState('saving');
          setTimeout(() => persist(), 180);
        }, 550);
      }

      function renderThumbs() {
        thumbsEl.innerHTML = slides.map((s, i) =>
          `<button class="slide-thumb ${i === currentIndex ? 'is-active' : ''}" data-index="${i}" aria-label="第 ${i + 1} 页">
            <span class="thumb-num">${String(i + 1).padStart(2, '0')}</span>
            <span class="thumb-clip"><span class="thumb-scale">${slideMarkup(s, i, false)}</span></span>
          </button>`).join('');
        thumbsEl.querySelectorAll('.slide-thumb').forEach((btn) => {
          btn.addEventListener('click', () => goTo(parseInt(btn.dataset.index, 10)));
        });
        body.querySelector('.slide-total').textContent = slides.length;
        body.querySelector('.stage-total').textContent = slides.length;
      }

      function updateInspector() {
        const slide = slides[currentIndex] || {};
        body.querySelectorAll('.layout-choice').forEach((b) => b.classList.toggle('is-active', b.dataset.layout === (slide.layout || 'cover')));
        body.querySelectorAll('.theme-swatch').forEach((b) => b.classList.toggle('is-active', b.dataset.theme === (slide.theme || 'aurora')));
        body.querySelector('.bullet-tools').style.display = slide.layout === 'content' ? '' : 'none';
        body.querySelector('.slide-status-label').textContent = '第 ' + (currentIndex + 1) + ' 页';
      }

      function bindSlideEditing() {
        holder.querySelectorAll('[contenteditable]').forEach((el) => {
          el.addEventListener('input', () => {
            const field = el.dataset.field;
            const slide = slides[currentIndex];
            if (!slide) return;
            let value = el.innerText.replace(/\u00a0/g, ' ');
            if (field === 'bullet') {
              const i = parseInt(el.dataset.index, 10);
              slide.bullets[i] = value;
            } else if (field) {
              slide[field] = value;
            }
            queueSave();
          });
          el.addEventListener('blur', () => {
            renderThumbs();
          });
          el.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') el.blur();
          });
        });
      }

      function renderMain(focusField) {
        const slide = slides[currentIndex];
        holder.innerHTML = slideMarkup(slide, currentIndex, true);
        bindSlideEditing();
        body.querySelector('.stage-counter strong').textContent = currentIndex + 1;
        body.querySelector('.slide-total').textContent = slides.length;
        body.querySelector('.stage-total').textContent = slides.length;
        updateInspector();
        if (focusField) {
          const el = holder.querySelector('[data-field="' + focusField + '"]');
          if (el) {
            el.focus();
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
      }

      function renderAll() {
        renderThumbs();
        renderMain();
      }

      function goTo(index) {
        if (!slides.length) return;
        currentIndex = Math.max(0, Math.min(slides.length - 1, index));
        renderThumbs();
        renderMain();
      }

      function updateCurrent(patch) {
        slides[currentIndex] = Object.assign({}, slides[currentIndex], patch);
        queueSave();
      }

      function addSlide() {
        const last = slides[currentIndex] || {};
        slides.splice(currentIndex + 1, 0, {
          layout: 'content',
          theme: last.theme || 'ocean',
          kicker: 'YUSEASEEKER OS',
          title: '新的一页',
          subtitle: '',
          bullets: ['从一个清晰的句子开始', '让画面替文字呼吸']
        });
        currentIndex++;
        renderAll();
        queueSave();
        setTimeout(() => {
          const el = holder.querySelector('[data-field="title"]');
          if (el) {
            el.focus();
            const r = document.createRange();
            r.selectNodeContents(el);
            r.collapse(false);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(r);
          }
        }, 60);
      }

      function deleteSlide() {
        if (slides.length <= 1) {
          YOS.toast('至少保留一页幻灯片', { type: 'error' });
          return;
        }
        slides.splice(currentIndex, 1);
        currentIndex = Math.min(currentIndex, slides.length - 1);
        renderAll();
        queueSave();
        YOS.toast('已删除当前幻灯片', { icon: 'trash' });
      }

      function loadDoc(doc) {
        if (!doc) return;
        if (dirty) persist(true);
        if (presentCleanup) presentCleanup();
        current = doc;
        docId = doc.id;
        titleInput.value = doc.name;
        const content = doc.content && typeof doc.content === 'object' ? doc.content : {};
        slides = Array.isArray(content.slides) && content.slides.length ? content.slides : blankDeck(doc.name).slides;
        currentIndex = 0;
        renderAll();
        setSaveState('saved');
        ctx.setTitle(doc.name, '演示');
        YOS.fs.setLast('slides', doc.id);
      }

      function present() {
        if (presentCleanup) presentCleanup();
        persist(true);
        let idx = currentIndex;
        const overlay = document.createElement('div');
        overlay.className = 'present-overlay';
        overlay.innerHTML = `
          <div class="present-top">
            <div class="present-brand">${YOS.logo(22)}<span>${text(titleInput.value || '演示')}</span></div>
            <div class="present-actions">
              <span class="present-pagenum"></span>
              <button class="present-close" title="退出放映">${YOS.icon('close')}</button>
            </div>
          </div>
          <div class="present-stage"></div>
          <div class="present-bottom">
            <span class="present-tip">${YOS.icon('chevronLeft')} ${YOS.icon('chevronRight')} 方向键切换 · Esc 退出</span>
            <div class="present-progress"><span></span></div>
            <div class="present-dots"></div>
          </div>
          <button class="present-arrow prev" title="上一页">${YOS.icon('chevronLeft')}</button>
          <button class="present-arrow next" title="下一页">${YOS.icon('chevronRight')}</button>`;
        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('is-open'));

        const stage = overlay.querySelector('.present-stage');
        const pagenum = overlay.querySelector('.present-pagenum');
        const dots = overlay.querySelector('.present-dots');
        const progress = overlay.querySelector('.present-progress span');

        function draw() {
          stage.innerHTML = slideMarkup(slides[idx], idx, false, 'present-slide');
          pagenum.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
          dots.innerHTML = slides.map((_, i) => '<button class="present-dot ' + (i === idx ? 'is-active' : '') + '" data-i="' + i + '"></button>').join('');
          dots.querySelectorAll('.present-dot').forEach((d) => d.addEventListener('click', (e) => {
            e.stopPropagation();
            idx = parseInt(d.dataset.i, 10);
            draw();
          }));
          progress.style.width = ((idx + 1) / slides.length * 100) + '%';
          stage.firstElementChild.classList.add('present-anim');
        }
        function step(dir) {
          idx = Math.max(0, Math.min(slides.length - 1, idx + dir));
          draw();
        }
        function closePresent() {
          document.removeEventListener('keydown', onKey);
          overlay.classList.remove('is-open');
          setTimeout(() => overlay.remove(), 260);
          presentCleanup = null;
        }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); closePresent(); }
          else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); step(1); }
          else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
          else if (e.key === 'Home') { idx = 0; draw(); }
          else if (e.key === 'End') { idx = slides.length - 1; draw(); }
        }
        overlay.querySelector('.present-close').addEventListener('click', closePresent);
        overlay.querySelector('.present-arrow.prev').addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
        overlay.querySelector('.present-arrow.next').addEventListener('click', (e) => { e.stopPropagation(); step(1); });
        overlay.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          if (e.clientX < window.innerWidth * 0.18) step(-1);
          else step(1);
        });
        document.addEventListener('keydown', onKey);
        presentCleanup = closePresent;
        draw();
      }

      // ---- events ----
      body.querySelectorAll('[data-cmd="new"]').forEach((b) => b.addEventListener('click', () => {
        if (dirty) persist(true);
        const deck = blankDeck('未命名演示');
        const doc = YOS.fs.create('slides', '未命名演示', deck);
        loadDoc(doc);
        titleInput.focus();
        titleInput.select();
      }));

      body.querySelectorAll('[data-cmd="open"]').forEach((b) => b.addEventListener('click', async () => {
        if (dirty) persist(true);
        const doc = await YOS.pickFile({ type: 'slides', title: '打开演示' });
        if (doc) loadDoc(doc);
      }));

      titleInput.addEventListener('input', queueSave);

      body.querySelector('[data-cmd="present"]').addEventListener('click', present);
      body.querySelector('[data-cmd="add"]').addEventListener('click', addSlide);
      body.querySelector('[data-cmd="delete"]').addEventListener('click', deleteSlide);
      body.querySelector('[data-cmd="prev"]').addEventListener('click', () => goTo(currentIndex - 1));
      body.querySelector('[data-cmd="next"]').addEventListener('click', () => goTo(currentIndex + 1));

      body.querySelectorAll('.layout-choice').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slide = slides[currentIndex];
          const layout = btn.dataset.layout;
          if (slide.layout === layout) return;
          slide.layout = layout;
          if (layout === 'content' && !Array.isArray(slide.bullets)) slide.bullets = ['从一个清晰的句子开始'];
          if (slide.subtitle == null) slide.subtitle = '';
          updateCurrent({});
          renderMain();
          renderThumbs();
        });
      });

      body.querySelectorAll('.theme-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateCurrent({ theme: btn.dataset.theme });
          renderMain();
          renderThumbs();
        });
      });

      body.querySelector('[data-cmd="add-bullet"]').addEventListener('click', () => {
        const slide = slides[currentIndex];
        if (!Array.isArray(slide.bullets)) slide.bullets = [];
        slide.bullets.push('新的要点');
        queueSave();
        renderMain();
        renderThumbs();
        setTimeout(() => {
          const items = holder.querySelectorAll('[data-field="bullet"]');
          if (items.length) items[items.length - 1].focus();
        }, 50);
      });

      body.querySelector('[data-cmd="remove-bullet"]').addEventListener('click', () => {
        const slide = slides[currentIndex];
        if (!Array.isArray(slide.bullets) || !slide.bullets.length) return;
        slide.bullets.pop();
        queueSave();
        renderMain();
        renderThumbs();
      });

      body.querySelector('[data-cmd="move-up"]').addEventListener('click', () => {
        if (currentIndex <= 0) return;
        const t = slides[currentIndex - 1];
        slides[currentIndex - 1] = slides[currentIndex];
        slides[currentIndex] = t;
        currentIndex--;
        renderAll();
        queueSave();
      });

      body.querySelector('[data-cmd="move-down"]').addEventListener('click', () => {
        if (currentIndex >= slides.length - 1) return;
        const t = slides[currentIndex + 1];
        slides[currentIndex + 1] = slides[currentIndex];
        slides[currentIndex] = t;
        currentIndex++;
        renderAll();
        queueSave();
      });

      body.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          clearTimeout(saveTimer);
          persist();
          YOS.toast('演示已保存', { icon: 'check' });
        }
      });

      const startId = ctx.options && ctx.options.fileId;
      let startDoc = startId ? YOS.fs.get(startId) : null;
      if (!startDoc) {
        const lastId = YOS.fs.last('slides');
        startDoc = lastId ? YOS.fs.get(lastId) : null;
      }
      if (!startDoc) startDoc = YOS.fs.byType('slides')[0] || YOS.fs.create('slides', '未命名演示', blankDeck('未命名演示'));
      loadDoc(startDoc);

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
          if (presentCleanup) presentCleanup();
        }
      };
    }
  });
})();
