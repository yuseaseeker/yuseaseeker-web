/* =========================================================
   欲海星辰 OS · Sheets
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];
  const ROWS = 60;
  const DEFAULT_W = 108;
  const DEFAULT_H = 30;

  function colIndex(letters) {
    let n = 0;
    for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n - 1;
  }

  function refParts(ref) {
    const m = /^([A-Z]+)(\d+)$/.exec(ref);
    if (!m) return null;
    return { col: colIndex(m[1]), row: parseInt(m[2], 10) - 1, letters: m[1] };
  }

  function expandRange(a, b) {
    const p1 = refParts(a);
    const p2 = refParts(b);
    if (!p1 || !p2) return [];
    const c1 = Math.min(p1.col, p2.col);
    const c2 = Math.max(p1.col, p2.col);
    const r1 = Math.min(p1.row, p2.row);
    const r2 = Math.max(p1.row, p2.row);
    const refs = [];
    for (let c = c1; c <= c2; c++) {
      for (let r = r1; r <= r2; r++) refs.push(COLS[c] + (r + 1));
    }
    return refs;
  }

  YOS.registerApp({
    id: 'sheets',
    name: '表格',
    en: 'Sheets',
    icon: 'sheets',
    colors: ['#1f9e63', '#116b44'],
    category: '办公',
    description: '处理表格和数据',
    width: 1140,
    height: 730,
    minWidth: 700,
    minHeight: 460,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('sheets-host');
      let docId = null;
      let current = null;
      let cells = {};
      let formats = {};
      let colWidths = {};
      let activeRef = 'A1';
      let saveTimer = null;
      let dirty = false;
      let lastFormula = '';

      body.innerHTML = `
        <div class="sheets-shell">
          <div class="sheets-head">
            <div class="sheet-file-actions">
              <button class="mini-btn" data-cmd="new" title="新建表格">${YOS.icon('filePlus')}<span>新建</span></button>
              <button class="mini-btn" data-cmd="open" title="打开表格">${YOS.icon('folderOpen')}<span>打开</span></button>
            </div>
            <div class="sheet-title-box">
              <input class="sheet-title" value="未命名表格" spellcheck="false" aria-label="表格标题">
              <div class="sheet-save-state"><span class="save-dot"></span><span class="save-text">已保存</span></div>
            </div>
            <div class="sheet-head-actions">
              <button class="mini-btn icon-only" data-cmd="import" title="导入 CSV">${YOS.icon('upload')}</button>
              <button class="mini-btn" data-cmd="export" title="导出 CSV">${YOS.icon('download')}<span>导出</span></button>
            </div>
          </div>

          <div class="sheet-toolbar">
            <div class="tool-group">
              <button class="tool-btn" data-format="bold" title="加粗">${YOS.icon('bold')}</button>
              <button class="tool-btn" data-format="italic" title="斜体">${YOS.icon('italic')}</button>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <button class="tool-btn" data-align="left" title="左对齐">${YOS.icon('alignLeft')}</button>
              <button class="tool-btn" data-align="center" title="居中">${YOS.icon('alignCenter')}</button>
              <button class="tool-btn" data-align="right" title="右对齐">${YOS.icon('alignRight')}</button>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group color-group">
              <label class="color-tool" title="文字颜色"><span>A</span><input type="color" value="#e9ebff" data-color="color"></label>
              <label class="color-tool fill-tool" title="单元格填充"><span></span><input type="color" value="#25284d" data-color="bg"></label>
            </div>
            <span class="tool-sep"></span>
            <div class="tool-group">
              <button class="tool-btn fx-btn" data-cmd="sum" title="插入求和公式">Σ</button>
              <button class="tool-btn" data-cmd="clear" title="清除内容">${YOS.icon('close')}</button>
            </div>
            <div class="sheet-toolbar-hint"><span class="live-dot"></span> 支持 SUM · AVERAGE · MIN · MAX · COUNT</div>
          </div>

          <div class="formula-bar">
            <span class="cell-ref">A1</span>
            <span class="fx-mark">fx</span>
            <input class="formula-input" spellcheck="false" placeholder="输入值或公式，例如 =SUM(C4:C8)">
          </div>

          <div class="sheet-grid-wrap">
            <table class="sheet-table"><colgroup></colgroup><thead></thead><tbody></tbody></table>
          </div>

          <div class="sheet-status">
            <span class="sheet-status-left"><span class="status-dot"></span> 就绪 · 20 列 × 60 行</span>
            <span class="sheet-status-right"><span class="active-info">A1</span><span class="status-sep"></span><span>本地自动保存</span></span>
          </div>
        </div>`;
      body.insertAdjacentHTML('beforeend', '<input type="file" class="csv-file" accept=".csv,text/csv" hidden>');

      const table = body.querySelector('.sheet-table');
      const tbody = table.querySelector('tbody');
      const thead = table.querySelector('thead');
      const colgroup = table.querySelector('colgroup');
      const titleInput = body.querySelector('.sheet-title');
      const formulaInput = body.querySelector('.formula-input');
      const cellRefEl = body.querySelector('.cell-ref');
      const activeInfo = body.querySelector('.active-info');
      const saveText = body.querySelector('.save-text');
      const saveDot = body.querySelector('.save-dot');
      const gridWrap = body.querySelector('.sheet-grid-wrap');

      function formatResult(value) {
        if (typeof value !== 'number') return value;
        if (!isFinite(value)) return '#VALUE!';
        const rounded = Math.round(value * 1000000) / 1000000;
        return String(rounded);
      }

      function resolveRef(ref, seen) {
        if (!ref) return 0;
        const clean = ref.toUpperCase().replace(/\$/g, '');
        if (!/^[A-Z]+\d+$/.test(clean)) return 0;
        if (seen.has(clean)) throw new Error('Circular');
        const raw = cells[clean];
        if (raw == null || raw === '') return 0;
        const str = String(raw).trim();
        if (str.startsWith('=')) {
          const next = new Set(seen);
          next.add(clean);
          const val = evaluateFormula(str, next);
          return typeof val === 'number' && isFinite(val) ? val : 0;
        }
        if (/^-?[\d,]+(\.\d+)?%?$/.test(str)) {
          const pct = str.endsWith('%');
          const n = parseFloat(str.replace(/,/g, '').replace('%', ''));
          return isNaN(n) ? 0 : (pct ? n / 100 : n);
        }
        return 0;
      }

      function numericArgs(args, seen) {
        const values = [];
        let nonEmpty = 0;
        args.split(/[,，;；]/).forEach((piece) => {
          const arg = piece.trim();
          if (!arg) return;
          if (/^[A-Z]+\d+:[A-Z]+\d+$/i.test(arg)) {
            const refs = expandRange(arg.split(':')[0].toUpperCase(), arg.split(':')[1].toUpperCase());
            refs.forEach((ref) => {
              values.push(resolveRef(ref, seen));
              if (cells[ref] != null && cells[ref] !== '') nonEmpty++;
            });
          } else if (/^[A-Z]+\d+$/i.test(arg)) {
            values.push(resolveRef(arg, seen));
            if (cells[arg.toUpperCase()] != null && cells[arg.toUpperCase()] !== '') nonEmpty++;
          } else {
            const n = parseFloat(arg.replace('%', ''));
            if (!isNaN(n)) { values.push(arg.endsWith('%') ? n / 100 : n); nonEmpty++; }
          }
        });
        return { values, nonEmpty };
      }

      function evaluateFormula(formula, seen) {
        const set = seen || new Set();
        try {
          let expr = String(formula).trim();
          if (!expr.startsWith('=')) return expr;
          expr = expr.slice(1).trim();
          if (!expr) return '';
          const fn = /^(SUM|AVERAGE|MIN|MAX|COUNT)\s*\(([\s\S]*)\)$/i.exec(expr);
          if (fn) {
            const name = fn[1].toUpperCase();
            const { values, nonEmpty } = numericArgs(fn[2], set);
            if (name === 'SUM') return values.reduce((a, b) => a + b, 0);
            if (name === 'AVERAGE') {
              const valid = values.filter((v) => isFinite(v));
              return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
            }
            if (name === 'MIN') return values.length ? Math.min.apply(null, values) : 0;
            if (name === 'MAX') return values.length ? Math.max.apply(null, values) : 0;
            if (name === 'COUNT') return nonEmpty;
          }
          // Basic arithmetic with cell references.
          let js = expr.replace(/%/g, '/100');
          js = js.replace(/([A-Z]+)(\d+)/g, (m) => {
            const v = resolveRef(m, set);
            return '(' + v + ')';
          });
          if (!/^[0-9+\-*/().\s]+$/.test(js)) return '#ERROR!';
          // eslint-disable-next-line no-new-func
          const result = Function('"use strict";return (' + js + ');')();
          return typeof result === 'number' && isFinite(result) ? result : '#VALUE!';
        } catch (err) {
          return '#CYCLE';
        }
      }

      function displayValue(ref) {
        const raw = cells[ref];
        if (raw == null || raw === '') return '';
        if (String(raw).startsWith('=')) {
          const val = evaluateFormula(String(raw));
          return formatResult(val);
        }
        return String(raw);
      }

      function applyCellFormat(input, ref) {
        const f = formats[ref] || {};
        input.style.fontWeight = f.bold ? '700' : '';
        input.style.fontStyle = f.italic ? 'italic' : '';
        input.style.textAlign = f.align || '';
        input.style.color = f.color || '';
        input.style.background = f.bg || '';
        input.style.fontSize = f.size ? f.size + 'px' : '';
      }

      function renderGrid() {
        const widths = COLS.map((c) => (colWidths[c] || DEFAULT_W) + 'px').join('');
        colgroup.innerHTML = '<col style="width:48px">' + COLS.map((c) => '<col style="width:' + (colWidths[c] || DEFAULT_W) + 'px">').join('');
        thead.innerHTML = '<tr><th class="corner-cell"><span class="corner-mark"></span></th>' + COLS.map((c) => '<th class="col-head" data-col="' + c + '">' + c + '</th>').join('') + '</tr>';
        let html = '';
        for (let r = 1; r <= ROWS; r++) {
          html += '<tr><th class="row-head">' + r + '</th>';
          for (let c = 0; c < COLS.length; c++) {
            const ref = COLS[c] + r;
            html += '<td><input class="sheet-cell" data-ref="' + ref + '" tabindex="0" spellcheck="false" autocomplete="off" aria-label="' + ref + '"></td>';
          }
          html += '</tr>';
        }
        tbody.innerHTML = html;
        // Header widths (row height handled in CSS).
        void widths;
        body.querySelectorAll('.sheet-cell').forEach((input) => {
          const ref = input.dataset.ref;
          input.value = displayValue(ref);
          applyCellFormat(input, ref);
        });
      }

      function refreshGrid(skipInput) {
        body.querySelectorAll('.sheet-cell').forEach((input) => {
          if (input === skipInput) return;
          const ref = input.dataset.ref;
          const next = displayValue(ref);
          if (input.value !== next) input.value = next;
        });
      }

      function setSaveState(state) {
        const wrap = body.querySelector('.sheet-save-state');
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
          name: titleInput.value.trim() || '未命名表格',
          content: { cells: JSON.parse(JSON.stringify(cells)), formats: JSON.parse(JSON.stringify(formats)), colWidths: JSON.parse(JSON.stringify(colWidths)) }
        });
        YOS.fs.setLast('sheets', docId);
        dirty = false;
        if (!silent) setSaveState('saved');
        ctx.setTitle(titleInput.value.trim() || '未命名表格', '表格');
      }

      function queueSave() {
        dirty = true;
        setSaveState('dirty');
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          setSaveState('saving');
          setTimeout(() => persist(), 160);
        }, 550);
      }

      function loadDoc(doc) {
        if (!doc) return;
        if (dirty) persist(true);
        current = doc;
        docId = doc.id;
        titleInput.value = doc.name;
        const content = doc.content && typeof doc.content === 'object' ? doc.content : {};
        cells = Object.assign({}, content.cells || {});
        formats = Object.assign({}, content.formats || {});
        colWidths = Object.assign({}, content.colWidths || {});
        activeRef = 'A1';
        renderGrid();
        setActive('A1', true);
        setSaveState('saved');
        ctx.setTitle(doc.name, '表格');
        YOS.fs.setLast('sheets', doc.id);
        gridWrap.scrollTop = 0;
        gridWrap.scrollLeft = 0;
      }

      function setActive(ref, skipFocus) {
        activeRef = ref;
        cellRefEl.textContent = ref;
        activeInfo.textContent = ref;
        formulaInput.value = cells[ref] == null ? '' : String(cells[ref]);
        const input = body.querySelector('.sheet-cell[data-ref="' + ref + '"]');
        if (input) {
          if (!skipFocus) {
            input.focus();
            input.selectionStart = input.value.length;
            input.selectionEnd = input.value.length;
          }
          applyCellFormat(input, ref);
          if (!skipFocus) input.value = cells[ref] == null ? '' : String(cells[ref]);
          // keep the active cell visible
          const wrapRect = gridWrap.getBoundingClientRect();
          const r = input.getBoundingClientRect();
          if (r.bottom > wrapRect.bottom - 6) gridWrap.scrollTop += r.bottom - wrapRect.bottom + 20;
          if (r.top < wrapRect.top + 34) gridWrap.scrollTop -= wrapRect.top + 40 - r.top;
          if (r.right > wrapRect.right - 6) gridWrap.scrollLeft += r.right - wrapRect.right + 30;
          if (r.left < wrapRect.left + 48) gridWrap.scrollLeft -= wrapRect.left + 52 - r.left;
        }
        updateToolbarState();
      }

      function updateToolbarState() {
        const f = formats[activeRef] || {};
        body.querySelectorAll('[data-format]').forEach((b) => b.classList.toggle('is-active', !!f[b.dataset.format]));
        body.querySelectorAll('[data-align]').forEach((b) => b.classList.toggle('is-active', (f.align || 'left') === b.dataset.align));
        const colorInput = body.querySelector('[data-color="color"]');
        const bgInput = body.querySelector('[data-color="bg"]');
        if (colorInput) colorInput.value = f.color || '#e9ebff';
        if (bgInput) bgInput.value = f.bg || '#25284d';
      }

      function setFormat(patch) {
        const f = Object.assign({}, formats[activeRef] || {}, patch);
        Object.keys(f).forEach((k) => {
          if (f[k] === '' || f[k] == null || f[k] === false) delete f[k];
        });
        formats[activeRef] = f;
        const input = body.querySelector('.sheet-cell[data-ref="' + activeRef + '"]');
        if (input) applyCellFormat(input, activeRef);
        updateToolbarState();
        queueSave();
      }

      function commitCell(ref, value) {
        const clean = String(value);
        if (clean === '') delete cells[ref];
        else cells[ref] = clean;
      }

      function navigate(ref, dr, dc) {
        const p = refParts(ref);
        if (!p) return;
        const c = Math.max(0, Math.min(COLS.length - 1, p.col + dc));
        const r = Math.max(0, Math.min(ROWS - 1, p.row + dr));
        setActive(COLS[c] + (r + 1));
      }

      // Event wiring
      tbody.addEventListener('focusin', (e) => {
        const input = e.target.closest('.sheet-cell');
        if (!input) return;
        const ref = input.dataset.ref;
        setActive(ref, true);
        input.value = cells[ref] == null ? '' : String(cells[ref]);
        input.selectionStart = input.value.length;
        input.selectionEnd = input.value.length;
      });

      tbody.addEventListener('focusout', (e) => {
        const input = e.target.closest('.sheet-cell');
        if (!input) return;
        const ref = input.dataset.ref;
        commitCell(ref, input.value);
        input.value = displayValue(ref);
        applyCellFormat(input, ref);
        refreshGrid();
        persist(true);
        setSaveState('saved');
      });

      tbody.addEventListener('input', (e) => {
        const input = e.target.closest('.sheet-cell');
        if (!input) return;
        commitCell(input.dataset.ref, input.value);
        formulaInput.value = input.value;
        lastFormula = input.value;
        refreshGrid(input);
        queueSave();
      });

      tbody.addEventListener('keydown', (e) => {
        const input = e.target.closest('.sheet-cell');
        if (!input) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          commitCell(input.dataset.ref, input.value);
          input.blur();
          navigate(input.dataset.ref, e.shiftKey ? -1 : 1, 0);
        } else if (e.key === 'Tab') {
          e.preventDefault();
          commitCell(input.dataset.ref, input.value);
          input.blur();
          navigate(input.dataset.ref, 0, e.shiftKey ? -1 : 1);
        } else if (e.key === 'Escape') {
          input.value = cells[input.dataset.ref] == null ? '' : displayValue(input.dataset.ref);
          input.blur();
        } else if (e.key === 'ArrowDown' && (e.altKey || e.ctrlKey)) {
          e.preventDefault();
          input.blur();
          navigate(input.dataset.ref, 1, 0);
        } else if (e.key === 'ArrowUp' && (e.altKey || e.ctrlKey)) {
          e.preventDefault();
          input.blur();
          navigate(input.dataset.ref, -1, 0);
        }
      });

      formulaInput.addEventListener('focus', () => {
        lastFormula = formulaInput.value;
      });
      formulaInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitCell(activeRef, formulaInput.value);
          refreshGrid();
          queueSave();
          const input = body.querySelector('.sheet-cell[data-ref="' + activeRef + '"]');
          if (input) input.value = displayValue(activeRef);
          navigate(activeRef, 1, 0);
        } else if (e.key === 'Escape') {
          formulaInput.value = cells[activeRef] == null ? '' : String(cells[activeRef]);
          formulaInput.blur();
        }
      });

      body.querySelectorAll('[data-format]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const f = formats[activeRef] || {};
          if (btn.dataset.format === 'bold') setFormat({ bold: !f.bold });
          if (btn.dataset.format === 'italic') setFormat({ italic: !f.italic });
        });
      });

      body.querySelectorAll('[data-align]').forEach((btn) => {
        btn.addEventListener('click', () => setFormat({ align: btn.dataset.align }));
      });

      body.querySelectorAll('[data-color]').forEach((input) => {
        input.addEventListener('input', () => {
          if (input.dataset.color === 'bg') setFormat({ bg: input.value });
          else setFormat({ color: input.value });
        });
      });

      body.querySelector('[data-cmd="sum"]').addEventListener('click', () => {
        formulaInput.value = '=SUM(';
        formulaInput.focus();
        formulaInput.setSelectionRange(formulaInput.value.length, formulaInput.value.length);
      });

      body.querySelector('[data-cmd="clear"]').addEventListener('click', () => {
        delete cells[activeRef];
        const input = body.querySelector('.sheet-cell[data-ref="' + activeRef + '"]');
        if (input) { input.value = ''; }
        formulaInput.value = '';
        queueSave();
      });

      body.querySelectorAll('[data-cmd="new"]').forEach((btn) => btn.addEventListener('click', () => {
        if (dirty) persist(true);
        const doc = YOS.fs.create('sheets', '未命名表格', { cells: {}, formats: {}, colWidths: {} });
        loadDoc(doc);
        titleInput.focus();
        titleInput.select();
      }));

      body.querySelectorAll('[data-cmd="open"]').forEach((btn) => btn.addEventListener('click', async () => {
        if (dirty) persist(true);
        const doc = await YOS.pickFile({ type: 'sheets', title: '打开表格' });
        if (doc) loadDoc(doc);
      }));

      titleInput.addEventListener('input', queueSave);

      body.querySelector('[data-cmd="export"]').addEventListener('click', () => {
        if (dirty) persist(true);
        const lines = [];
        for (let r = 1; r <= ROWS; r++) {
          const row = [];
          let has = false;
          for (let c = 0; c < COLS.length; c++) {
            const ref = COLS[c] + r;
            const raw = cells[ref] || '';
            if (raw) has = true;
            row.push('"' + String(raw).replace(/"/g, '""') + '"');
          }
          if (has) lines.push(row.join(','));
        }
        const csv = '\ufeff' + lines.join('\r\n');
        const name = (titleInput.value.trim() || '表格').replace(/[\\/:*?"<>|]/g, '-');
        YOS.download(name + '.csv', csv, 'text/csv;charset=utf-8');
        YOS.toast('已导出 CSV 文件', { icon: 'download' });
      });

      const csvInput = body.querySelector('.csv-file');
      body.querySelector('[data-cmd="import"]').addEventListener('click', () => csvInput.click());
      csvInput.addEventListener('change', () => {
        const file = csvInput.files && csvInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '').replace(/^\ufeff/, '');
          const rows = [];
          let row = [];
          let field = '';
          let quoted = false;
          for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (quoted) {
              if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
              else if (ch === '"') quoted = false;
              else field += ch;
            } else if (ch === '"') quoted = true;
            else if (ch === ',') { row.push(field); field = ''; }
            else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
            else if (ch !== '\r') field += ch;
          }
          if (field || row.length) { row.push(field); rows.push(row); }
          cells = {};
          const maxRows = Math.min(rows.length, ROWS);
          for (let r = 0; r < maxRows; r++) {
            for (let c = 0; c < Math.min(rows[r].length, COLS.length); c++) {
              if (rows[r][c] !== '') cells[COLS[c] + (r + 1)] = rows[r][c];
            }
          }
          refreshGrid();
          setActive('A1', true);
          queueSave();
          YOS.toast('已导入 ' + file.name, { icon: 'upload' });
          csvInput.value = '';
        };
        reader.readAsText(file, 'utf-8');
      });

      // column resize
      thead.addEventListener('pointerdown', (e) => {
        const th = e.target.closest('.col-head');
        if (!th) return;
        const col = th.dataset.col;
        const startX = e.clientX;
        const startW = colWidths[col] || DEFAULT_W;
        const move = (ev) => {
          const w = Math.max(64, startW + ev.clientX - startX);
          colWidths[col] = w;
          const idx = COLS.indexOf(col) + 1;
          const colEl = colgroup.querySelectorAll('col')[idx];
          if (colEl) colEl.style.width = w + 'px';
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          queueSave();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });

      // Header clicks select whole column/row visual hint.
      thead.addEventListener('click', (e) => {
        const th = e.target.closest('.col-head');
        if (!th) return;
        body.querySelectorAll('.col-head').forEach((h) => h.classList.toggle('is-selected', h === th));
        setActive(th.dataset.col + '1');
      });
      tbody.addEventListener('click', (e) => {
        const rh = e.target.closest('.row-head');
        if (!rh) return;
        body.querySelectorAll('.row-head').forEach((h) => h.classList.toggle('is-selected', h === rh));
      });

      body.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          clearTimeout(saveTimer);
          persist();
          YOS.toast('表格已保存', { icon: 'check' });
        }
      });

      const startId = ctx.options && ctx.options.fileId;
      let startDoc = startId ? YOS.fs.get(startId) : null;
      if (!startDoc) {
        const lastId = YOS.fs.last('sheets');
        startDoc = lastId ? YOS.fs.get(lastId) : null;
      }
      if (!startDoc) startDoc = YOS.fs.byType('sheets')[0] || YOS.fs.create('sheets', '未命名表格', { cells: {}, formats: {}, colWidths: {} });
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
        }
      };
    }
  });
})();
