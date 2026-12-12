/* =========================================================
   欲海星辰 OS · Calculator
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const HIST_KEY = 'yos.calculator.history.v1';

  function pretty(value) {
    if (value === 'Error') return value;
    let str = String(value);
    if (str.includes('e')) return str;
    if (str.length > 15) {
      const n = Number(str);
      return String(parseFloat(n.toPrecision(12)));
    }
    return str;
  }

  function groupNumber(str) {
    if (str === 'Error') return str;
    const neg = str.startsWith('-');
    if (neg) str = str.slice(1);
    if (str.includes('e')) return (neg ? '-' : '') + str;
    const [int, dec] = str.split('.');
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + grouped + (dec !== undefined ? '.' + dec : '');
  }

  YOS.registerApp({
    id: 'calculator',
    name: '计算器',
    en: 'Calculator',
    icon: 'calculator',
    colors: ['#6d6d6d', '#3a3a3a'],
    category: '工具',
    description: '标准计算器',
    width: 410,
    height: 650,
    minWidth: 340,
    minHeight: 480,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('calc-host');
      let current = '0';
      let previous = null;
      let operator = null;
      let waiting = false;
      let expression = '';
      let history = YOS.storage.get(HIST_KEY, []);
      let historyOpen = false;
      let lastResult = null;

      body.innerHTML = `
        <div class="calc-shell">
          <div class="calc-glow"></div>
          <div class="calc-head">
            <div class="calc-brand"><span class="calc-dot"></span><span>计算器</span><small>标准</small></div>
            <button class="calc-history-toggle" title="历史记录">${YOS.icon('refresh')}<span>历史</span></button>
          </div>
          <div class="calc-display">
            <div class="calc-expression"></div>
            <div class="calc-result">0</div>
            <div class="calc-memory">标准计算</div>
          </div>
          <div class="calc-function-row">
            <button data-sci="sqrt" title="平方根">√</button>
            <button data-sci="square" title="平方">x²</button>
            <button data-sci="reciprocal" title="倒数">1/x</button>
            <button data-sci="pi" title="圆周率">π</button>
          </div>
          <div class="calc-keypad">
            <button class="calc-key key-fn" data-action="clear">AC</button>
            <button class="calc-key key-fn" data-action="sign">±</button>
            <button class="calc-key key-fn" data-action="percent">%</button>
            <button class="calc-key key-op" data-op="÷">÷</button>
            <button class="calc-key" data-digit="7">7</button>
            <button class="calc-key" data-digit="8">8</button>
            <button class="calc-key" data-digit="9">9</button>
            <button class="calc-key key-op" data-op="×">×</button>
            <button class="calc-key" data-digit="4">4</button>
            <button class="calc-key" data-digit="5">5</button>
            <button class="calc-key" data-digit="6">6</button>
            <button class="calc-key key-op" data-op="−">−</button>
            <button class="calc-key" data-digit="1">1</button>
            <button class="calc-key" data-digit="2">2</button>
            <button class="calc-key" data-digit="3">3</button>
            <button class="calc-key key-op" data-op="+">+</button>
            <button class="calc-key key-zero" data-digit="0">0</button>
            <button class="calc-key" data-action="decimal">.</button>
            <button class="calc-key key-equals" data-action="equals">=</button>
          </div>
          <div class="calc-bottom">
            <span>${YOS.icon('command')} 支持键盘输入</span>
            <span class="calc-hint">Esc 清零 · Backspace 删除</span>
          </div>
          <div class="calc-history" hidden>
            <div class="calc-history-head"><strong>历史记录</strong><button data-clear-history>清空</button></div>
            <div class="calc-history-list"></div>
          </div>
        </div>`;

      const resultEl = body.querySelector('.calc-result');
      const expressionEl = body.querySelector('.calc-expression');
      const historyPanel = body.querySelector('.calc-history');
      const historyList = body.querySelector('.calc-history-list');
      const shell = body.querySelector('.calc-shell');

      function draw() {
        resultEl.textContent = groupNumber(pretty(current));
        expressionEl.textContent = expression || (lastResult != null ? '上次结果 · ' + groupNumber(pretty(lastResult)) : '');
        resultEl.classList.toggle('is-small', String(pretty(current)).length > 11);
        body.querySelectorAll('[data-op]').forEach((b) => b.classList.toggle('is-active', operator === b.dataset.op && waiting));
      }

      function drawHistory() {
        if (!history.length) {
          historyList.innerHTML = '<div class="calc-history-empty">还没有计算记录</div>';
          return;
        }
        historyList.innerHTML = history.map((h, i) => `<button class="history-item" data-history="${i}">
          <span class="history-exp">${YOS.escapeHTML(h.expression)}</span>
          <strong>${YOS.escapeHTML(h.result)}</strong>
        </button>`).join('');
        historyList.querySelectorAll('[data-history]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const h = history[parseInt(btn.dataset.history, 10)];
            current = h.result.replace(/,/g, '');
            expression = '';
            previous = null;
            operator = null;
            waiting = false;
            historyOpen = false;
            historyPanel.hidden = true;
            body.querySelector('.calc-history-toggle').classList.remove('is-active');
            draw();
          });
        });
      }

      function saveHistory() {
        YOS.storage.set(HIST_KEY, history.slice(0, 30));
        drawHistory();
      }

      function inputDigit(d) {
        if (current === 'Error') current = '0';
        if (waiting) { current = d; waiting = false; expression = ''; }
        else if (current === '0') current = d;
        else if (current.replace('-', '').replace('.', '').length < 15) current += d;
        draw();
      }

      function inputDecimal() {
        if (current === 'Error') current = '0';
        if (waiting) { current = '0.'; waiting = false; expression = ''; }
        else if (!current.includes('.')) current += '.';
        draw();
      }

      function clearAll() {
        current = '0';
        previous = null;
        operator = null;
        waiting = false;
        expression = '';
        lastResult = null;
        draw();
      }

      function calc(a, b, op) {
        const x = parseFloat(a);
        const y = parseFloat(b);
        if (isNaN(x) || isNaN(y)) return 'Error';
        let val;
        if (op === '+') val = x + y;
        else if (op === '−') val = x - y;
        else if (op === '×') val = x * y;
        else if (op === '÷') val = y === 0 ? 'Error' : x / y;
        else val = y;
        if (val === 'Error') return val;
        if (!isFinite(val)) return 'Error';
        return pretty(val);
      }

      function chooseOp(op) {
        if (current === 'Error') return;
        const num = current;
        if (operator && !waiting && previous != null) {
          const res = calc(previous, num, operator);
          current = res;
          previous = res;
        } else {
          previous = num;
        }
        operator = op;
        waiting = true;
        expression = groupNumber(previous) + ' ' + op;
        draw();
      }

      function equals() {
        if (operator == null || previous == null) {
          lastResult = current;
          expression = groupNumber(current) + ' =';
          draw();
          return;
        }
        const exp = groupNumber(previous) + ' ' + operator + ' ' + groupNumber(current) + ' =';
        const result = calc(previous, current, operator);
        history.unshift({ expression: exp, result: groupNumber(result), ts: Date.now() });
        history = history.slice(0, 30);
        saveHistory();
        current = result === 'Error' ? 'Error' : String(result).replace(/,/g, '');
        previous = null;
        operator = null;
        waiting = true;
        expression = exp;
        lastResult = current;
        draw();
      }

      function action(name) {
        if (name === 'clear') clearAll();
        else if (name === 'sign') {
          if (current !== '0' && current !== 'Error') current = current.startsWith('-') ? current.slice(1) : '-' + current;
          draw();
        } else if (name === 'percent') {
          if (current !== 'Error') current = pretty(parseFloat(current) / 100);
          draw();
        } else if (name === 'decimal') inputDecimal();
        else if (name === 'equals') equals();
        else if (name === 'backspace') {
          if (waiting) return;
          if (current === 'Error') { clearAll(); return; }
          current = current.length > 1 ? current.slice(0, -1) : '0';
          if (current === '-') current = '0';
          draw();
        }
      }

      function sci(kind) {
        if (current === 'Error') return;
        const value = parseFloat(current);
        if (kind === 'sqrt') {
          current = value < 0 ? 'Error' : pretty(Math.sqrt(value));
          expression = '√ ' + value;
        } else if (kind === 'square') {
          current = pretty(value * value);
          expression = value + '²';
        } else if (kind === 'reciprocal') {
          current = value === 0 ? 'Error' : pretty(1 / value);
          expression = '1 / ' + value;
        } else if (kind === 'pi') {
          current = String(Math.PI);
          expression = 'π';
        }
        waiting = false;
        draw();
      }

      body.querySelectorAll('[data-digit]').forEach((btn) => {
        btn.addEventListener('click', () => inputDigit(btn.dataset.digit));
      });
      body.querySelectorAll('[data-op]').forEach((btn) => {
        btn.addEventListener('click', () => chooseOp(btn.dataset.op));
      });
      body.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => action(btn.dataset.action));
      });
      body.querySelectorAll('[data-sci]').forEach((btn) => {
        btn.addEventListener('click', () => sci(btn.dataset.sci));
      });
      body.querySelector('.calc-history-toggle').addEventListener('click', () => {
        historyOpen = !historyOpen;
        historyPanel.hidden = !historyOpen;
        body.querySelector('.calc-history-toggle').classList.toggle('is-active', historyOpen);
        shell.classList.toggle('history-open', historyOpen);
        if (historyOpen) drawHistory();
      });
      body.querySelector('[data-clear-history]').addEventListener('click', () => {
        history = [];
        saveHistory();
      });

      function onKey(e) {
        const win = body.closest('.window');
        if (!win || !win.classList.contains('is-active')) return;
        if (e.target.matches('input, textarea, [contenteditable]')) return;
        const k = e.key;
        if (/^\d$/.test(k)) { e.preventDefault(); inputDigit(k); }
        else if (k === '.') { e.preventDefault(); inputDecimal(); }
        else if (k === '+') { e.preventDefault(); chooseOp('+'); }
        else if (k === '-') { e.preventDefault(); chooseOp('−'); }
        else if (k === '*') { e.preventDefault(); chooseOp('×'); }
        else if (k === '/') { e.preventDefault(); chooseOp('÷'); }
        else if (k === 'Enter' || k === '=') { e.preventDefault(); equals(); }
        else if (k === '%') { e.preventDefault(); action('percent'); }
        else if (k === 'Backspace') { e.preventDefault(); action('backspace'); }
        else if (k === 'Escape') { e.preventDefault(); clearAll(); }
      }

      document.addEventListener('keydown', onKey);
      draw();
      drawHistory();
      ctx.setTitle('计算器', '标准');
      setTimeout(() => body.closest('.window')?.focus(), 80);

      return {
        destroy() { document.removeEventListener('keydown', onKey); }
      };
    }
  });
})();
