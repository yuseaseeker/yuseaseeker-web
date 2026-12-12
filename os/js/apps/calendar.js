/* =========================================================
   欲海星辰 OS · Calendar
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const EVENTS_KEY = 'yos.calendar.events.v1';
  const WEEK = ['一', '二', '三', '四', '五', '六', '日'];

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }

  function seedEvents() {
    const today = new Date();
    const mk = (offset) => { const d = new Date(today); d.setDate(d.getDate() + offset); return dateKey(d); };
    return [
      { id: YOS.uid('ev'), date: mk(0), time: '10:30', title: '团队周会', color: 'violet' },
      { id: YOS.uid('ev'), date: mk(0), time: '15:00', title: '项目评审', color: 'coral' },
      { id: YOS.uid('ev'), date: mk(1), time: '09:30', title: '整理季度计划', color: 'teal' },
      { id: YOS.uid('ev'), date: mk(3), time: '19:00', title: '客户晚餐', color: 'amber' },
      { id: YOS.uid('ev'), date: mk(-4), time: '14:00', title: '设计稿确认', color: 'rose' }
    ];
  }

  YOS.registerApp({
    id: 'calendar',
    name: '日历',
    en: 'Calendar',
    icon: 'calendar',
    colors: ['#3a7bd5', '#1d4f92'],
    category: '工具',
    description: '查看日程安排',
    width: 1030,
    height: 700,
    minWidth: 760,
    minHeight: 500,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('calendar-host');
      let events = YOS.storage.get(EVENTS_KEY, null);
      if (!Array.isArray(events)) { events = seedEvents(); YOS.storage.set(EVENTS_KEY, events); }
      const today = new Date();
      let viewYear = today.getFullYear();
      let viewMonth = today.getMonth();
      let selectedKey = dateKey(today);

      body.innerHTML = `
        <div class="calendar-shell">
          <header class="calendar-head">
            <div class="calendar-title-block">
              <span class="calendar-overline">日历</span>
              <h1>日历</h1>
              <p>查看和管理你的日程安排。</p>
            </div>
            <div class="calendar-controls">
              <div class="month-nav">
                <button data-month="-1" title="上个月">${YOS.icon('chevronLeft')}</button>
                <button data-month="1" title="下个月">${YOS.icon('chevronRight')}</button>
              </div>
              <button class="btn btn-ghost calendar-today-btn">今天</button>
              <div class="month-label"><strong>2026</strong><span>十二月</span></div>
            </div>
          </header>

          <div class="calendar-main">
            <section class="calendar-board">
              <div class="calendar-week-head">${WEEK.map((w, i) => `<span class="${i > 4 ? 'is-weekend' : ''}">${w}</span>`).join('')}</div>
              <div class="calendar-grid"></div>
            </section>

            <aside class="calendar-side">
              <div class="selected-day-head">
                <div class="selected-day-number">10</div>
                <div><span class="selected-day-week">星期四</span><strong class="selected-day-label">2026 年</strong></div>
                <span class="today-pill" hidden>今天</span>
              </div>
              <div class="side-divider"></div>
              <div class="selected-day-events"></div>
              <div class="event-form">
                <div class="event-form-label">${YOS.icon('plus')} 添加日程</div>
                <input class="event-title-input" type="text" placeholder="要做什么？" maxlength="40">
                <div class="event-form-row">
                  <input class="event-time-input" type="time" value="09:00">
                  <button class="btn btn-primary event-add-btn">添加</button>
                </div>
              </div>
            </aside>
          </div>

          <footer class="calendar-status">
            <span><span class="status-dot"></span> 日程保存在本地</span>
            <span class="month-event-count">本月 0 个日程</span>
          </footer>
        </div>`;

      const grid = body.querySelector('.calendar-grid');
      const monthLabel = body.querySelector('.month-label');
      const side = body.querySelector('.calendar-side');
      const dayNumber = body.querySelector('.selected-day-number');
      const dayWeek = body.querySelector('.selected-day-week');
      const dayLabel = body.querySelector('.selected-day-label');
      const todayPill = body.querySelector('.today-pill');
      const eventsWrap = body.querySelector('.selected-day-events');
      const eventTitle = body.querySelector('.event-title-input');
      const eventTime = body.querySelector('.event-time-input');

      function save() {
        YOS.storage.set(EVENTS_KEY, events);
      }

      function eventsFor(key) {
        return events.filter((e) => e.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      }

      function renderSide() {
        const d = fromKey(selectedKey);
        dayNumber.textContent = d.getDate();
        dayWeek.textContent = '星期' + WEEK[(d.getDay() + 6) % 7];
        dayLabel.textContent = d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月' + (selectedKey === dateKey(new Date()) ? ' · 今日' : '');
        todayPill.hidden = selectedKey !== dateKey(new Date());
        const list = eventsFor(selectedKey);
        if (!list.length) {
          eventsWrap.innerHTML = `<div class="day-empty">
            <span class="day-empty-orbit">${YOS.icon('calendar')}</span>
            <strong>暂无日程</strong>
            <p>可以在下方添加新的日程。</p>
          </div>`;
          return;
        }
        eventsWrap.innerHTML = list.map((e) => `<div class="day-event" data-event-id="${e.id}">
          <span class="day-event-color color-${e.color || 'violet'}"></span>
          <span class="day-event-time">${YOS.escapeHTML(e.time || '')}</span>
          <span class="day-event-title">${YOS.escapeHTML(e.title)}</span>
          <button class="day-event-del" title="删除">${YOS.icon('close')}</button>
        </div>`).join('');
        eventsWrap.querySelectorAll('.day-event-del').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.closest('.day-event').dataset.eventId;
            events = events.filter((ev) => ev.id !== id);
            save();
            render();
          });
        });
      }

      function render() {
        const first = new Date(viewYear, viewMonth, 1);
        const offset = (first.getDay() + 6) % 7;
        const start = new Date(viewYear, viewMonth, 1 - offset);
        const cellCount = 42;
        const todayKey = dateKey(new Date());
        monthLabel.innerHTML = '<strong>' + viewYear + '</strong><span>' + ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'][viewMonth] + '</span>';
        grid.innerHTML = '';
        for (let i = 0; i < cellCount; i++) {
          const d = new Date(start);
          d.setDate(start.getDate() + i);
          const key = dateKey(d);
          const inMonth = d.getMonth() === viewMonth;
          const cell = document.createElement('button');
          cell.className = 'calendar-cell' + (inMonth ? '' : ' is-outside') + (key === todayKey ? ' is-today' : '') + (key === selectedKey ? ' is-selected' : '');
          cell.dataset.date = key;
          const evs = eventsFor(key);
          cell.innerHTML = `<span class="cell-day">${d.getDate()}</span>
            <span class="cell-events">
              ${evs.slice(0, 3).map((e) => `<span class="cell-event"><i class="color-${e.color || 'violet'}"></i><span>${YOS.escapeHTML(e.title)}</span></span>`).join('')}
              ${evs.length > 3 ? '<span class="cell-more">+' + (evs.length - 3) + ' 更多</span>' : ''}
            </span>`;
          cell.addEventListener('click', () => {
            selectedKey = key;
            if (!inMonth) {
              viewYear = d.getFullYear();
              viewMonth = d.getMonth();
            }
            render();
          });
          cell.addEventListener('dblclick', () => {
            selectedKey = key;
            renderSide();
            eventTitle.focus();
          });
          grid.appendChild(cell);
        }
        renderSide();
        const monthCount = events.filter((e) => {
          const d = fromKey(e.date);
          return d.getFullYear() === viewYear && d.getMonth() === viewMonth;
        }).length;
        body.querySelector('.month-event-count').textContent = '本月 ' + monthCount + ' 个日程';
      }

      function addEvent() {
        const title = eventTitle.value.trim();
        if (!title) { eventTitle.focus(); return; }
        events.push({ id: YOS.uid('ev'), date: selectedKey, time: eventTime.value || '09:00', title, color: ['violet', 'teal', 'coral', 'amber', 'rose'][events.length % 5] });
        eventTitle.value = '';
        save();
        render();
        YOS.toast('日程已添加', { icon: 'check' });
      }

      body.querySelector('.calendar-today-btn').addEventListener('click', () => {
        const now = new Date();
        viewYear = now.getFullYear();
        viewMonth = now.getMonth();
        selectedKey = dateKey(now);
        render();
      });
      body.querySelectorAll('[data-month]').forEach((btn) => {
        btn.addEventListener('click', () => {
          viewMonth += parseInt(btn.dataset.month, 10);
          if (viewMonth < 0) { viewMonth = 11; viewYear--; }
          if (viewMonth > 11) { viewMonth = 0; viewYear++; }
          render();
        });
      });
      body.querySelector('.event-add-btn').addEventListener('click', addEvent);
      eventTitle.addEventListener('keydown', (e) => { if (e.key === 'Enter') addEvent(); });

      ctx.setTitle('日历', '日程');
      render();
      return {
        destroy() { save(); }
      };
    }
  });
})();
