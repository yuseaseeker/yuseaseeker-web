/* =========================================================
   欲海星辰 OS · Terminal
   ========================================================= */
(function () {
  const YOS = window.YOS;
  const APP_LIST = () => YOS.apps.map((a) => a.id).join('  ');

  function stripHTML(html) {
    const d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  YOS.registerApp({
    id: 'terminal',
    name: '终端',
    en: 'Terminal',
    icon: 'terminal',
    colors: ['#3d3d3d', '#171717'],
    category: '系统',
    description: '命令行终端',
    width: 780,
    height: 540,
    minWidth: 520,
    minHeight: 340,
    singleton: true,
    dock: true,

    mount(body, ctx) {
      body.classList.add('terminal-host');
      let cmdHistory = [];
      let historyIndex = -1;

      body.innerHTML = `
        <div class="terminal-shell">
          <div class="terminal-head">
            <span class="terminal-tabs"><i class="is-active"></i><span>yuseasekr@yos — terminal</span></span>
            <span class="terminal-head-right">${YOS.icon('terminal')} 终端</span>
          </div>
          <div class="terminal-screen">
            <div class="terminal-output"></div>
            <form class="terminal-input-line">
              <span class="terminal-prompt"><span class="prompt-user">yuseasekr</span><span class="prompt-at">@</span><span class="prompt-host">yos</span><span class="prompt-path">~</span><span class="prompt-sign">❯</span></span>
              <input class="terminal-input" type="text" spellcheck="false" autocomplete="off" aria-label="终端输入">
            </form>
          </div>
        </div>`;

      const output = body.querySelector('.terminal-output');
      const input = body.querySelector('.terminal-input');
      const screen = body.querySelector('.terminal-screen');

      function line(text, cls) {
        const el = document.createElement('div');
        el.className = 'terminal-line' + (cls ? ' ' + cls : '');
        el.textContent = text;
        output.appendChild(el);
        return el;
      }

      function htmlLine(html, cls) {
        const el = document.createElement('div');
        el.className = 'terminal-line' + (cls ? ' ' + cls : '');
        el.innerHTML = html;
        output.appendChild(el);
        return el;
      }

      function print(text, cls) {
        String(text).split('\n').forEach((l) => line(l, cls));
        scrollBottom();
      }

      function scrollBottom() {
        screen.scrollTop = screen.scrollHeight;
      }

      function banner() {
        htmlLine('<pre class="terminal-banner">' +
          '<span class="tb-spark"> </span>   <span class="tb-a">╭──────────────────────────────╮</span>\n' +
          '<span class="tb-spark"> </span>   <span class="tb-a">│</span>  <span class="tb-title">Y U S E A S E K R   O S</span>  <span class="tb-a">│</span>\n' +
          '<span class="tb-spark"> </span>   <span class="tb-a">│</span>  <span class="tb-sub">欲 海 星 辰 · 终 端</span>  <span class="tb-a">│</span>\n' +
          '<span class="tb-spark"> </span>   <span class="tb-a">╰──────────────────────────────╯</span>\n' +
          '</pre>');
        line('欲海星辰 OS 1.0.0 · 输入 help 查看可用命令。', 'terminal-muted');
        line('');
      }

      function openApp(id) {
        if (!id) { print('用法：open <应用>   可用应用：' + APP_LIST(), 'terminal-error'); return; }
        const app = YOS.getApp(id);
        if (!app) {
          const near = YOS.apps.find((a) => a.id.includes(id) || a.name.includes(id));
          if (near) { ctx.openApp(near.id); print('正在打开 ' + near.name + '…', 'terminal-ok'); return; }
          print('找不到应用：' + id, 'terminal-error');
          return;
        }
        ctx.openApp(app.id);
        print('正在打开 ' + app.name + '…', 'terminal-ok');
      }

      function command(raw) {
        const inputValue = raw.trim();
        if (!inputValue) return;
        line('yuseasekr@yos:~ ❯ ' + inputValue, 'terminal-echo');
        cmdHistory.unshift(inputValue);
        cmdHistory = cmdHistory.slice(0, 60);
        historyIndex = -1;

        const parts = inputValue.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        const cmd = (parts.shift() || '').toLowerCase();
        const args = parts.map((p) => p.replace(/^"|"$/g, ''));

        switch (cmd) {
          case 'help':
            htmlLine('<span class="terminal-ok">可用指令</span>\n' +
              '  <b>help</b>              显示帮助\n' +
              '  <b>ls</b>                列出文件\n' +
              '  <b>open</b> &lt;应用&gt;     打开应用\n' +
              '  <b>cat</b> &lt;文件&gt;      阅读文档内容\n' +
              '  <b>apps</b>              列出所有应用\n' +
              '  <b>theme</b> &lt;颜色&gt;     切换强调色 (blue/teal/green/purple/orange/pink)\n' +
              '  <b>wall</b> &lt;壁纸&gt;      切换壁纸 (bloom/aurora/nebula/ocean/ember/void)\n' +
              '  <b>lock</b>              锁定屏幕\n' +
              '  <b>date</b>              显示当前日期时间\n' +
              '  <b>whoami</b>            显示当前用户\n' +
              '  <b>neofetch</b>          系统信息\n' +
              '  <b>echo</b> &lt;文字&gt;      输出文字\n' +
              '  <b>banner</b>            显示欢迎横幅\n' +
              '  <b>clear</b>             清空终端\n' +
              '  <b>exit</b>              关闭终端');
            break;
          case 'ls': {
            const docs = YOS.fs.all().sort((a, b) => b.updated - a.updated);
            if (!docs.length) { print('没有文件。', 'terminal-muted'); break; }
            line('总计 ' + docs.length + ' 项', 'terminal-muted');
            docs.forEach((d) => {
              const type = d.type === 'writer' ? 'doc ' : d.type === 'sheets' ? 'sheet' : 'deck';
              htmlLine('<span class="terminal-perm">' + type + '</span>  <span class="terminal-file">' + YOS.escapeHTML(d.name) + '</span>  <span class="terminal-muted">' + YOS.relativeTime(d.updated) + '</span>  <span class="terminal-dim">' + d.id + '</span>');
            });
            break;
          }
          case 'open':
            openApp(args[0]);
            break;
          case 'apps':
            print('已安装应用：');
            YOS.apps.forEach((a) => htmlLine('  <span class="terminal-accent">' + a.id.padEnd(12, ' ') + '</span> <span class="terminal-muted">' + YOS.escapeHTML(a.name) + '</span>'));
            break;
          case 'cat': {
            const q = args.join(' ');
            const docs = YOS.fs.all();
            const doc = docs.find((d) => d.id === q) || docs.find((d) => d.name.includes(q)) || docs[0];
            if (!docs.length) { print('没有文件。', 'terminal-error'); break; }
            if (!q) { print('用法：cat <文件名>', 'terminal-error'); break; }
            if (!doc) { print('找不到文件：' + q, 'terminal-error'); break; }
            line('── ' + doc.name + ' ──', 'terminal-accent');
            if (doc.type === 'writer') print(stripHTML(doc.content).slice(0, 900) || '(空白文稿)');
            else if (doc.type === 'sheets') print('表格 · ' + Object.keys((doc.content && doc.content.cells) || {}).length + ' 个单元格');
            else print('演示 · ' + ((doc.content && doc.content.slides) || []).length + ' 页幻灯片');
            line('');
            break;
          }
          case 'date':
            print(new Date().toString(), 'terminal-accent');
            print(YOS.formatDate(new Date()) + ' · ' + YOS.formatTime(new Date(), true));
            break;
          case 'whoami':
            print(YOS.prefs.username + ' · 本地管理员');
            break;
          case 'pwd':
            print('/home/yuseasekr');
            break;
          case 'echo':
            print(args.join(' '));
            break;
          case 'banner':
            banner();
            break;
          case 'neofetch':
            htmlLine('<pre class="neofetch">' +
              '<span class="nf-logo">' +
              '  ██████  \n' +
              '  ██████  \n' +
              '  ██████  \n' +
              '  ██████  \n' +
              '</span><span class="nf-info">' +
              '<span class="terminal-accent">' + YOS.prefs.username + '@yos</span>\n' +
              '────────────────────\n' +
              '<b>OS</b>       欲海星辰 OS 1.0.0\n' +
              '<b>Shell</b>    terminal 1.0\n' +
              '<b>DE</b>       YOS Shell\n' +
              '<b>Theme</b>    ' + YOS.escapeHTML(YOS.prefs.accent) + ' / ' + YOS.escapeHTML(YOS.prefs.wallpaper) + '\n' +
              '<b>Files</b>    ' + YOS.fs.stats().count + ' documents\n' +
              '<b>Memory</b>   ' + YOS.formatBytes(YOS.fs.stats().bytes) + ' used\n' +
              '</span></pre>');
            break;
          case 'theme': {
            const name = args[0];
            if (!name || !YOS.ACCENTS[name]) { print('可用颜色：' + Object.keys(YOS.ACCENTS).join(' / '), 'terminal-error'); break; }
            YOS.savePrefs({ accent: name });
            YOS.applyPreferences();
            print('强调色已切换为 ' + name, 'terminal-ok');
            break;
          }
          case 'wall': {
            const name = args[0];
            const allowed = ['bloom', 'aurora', 'nebula', 'ocean', 'ember', 'void'];
            if (!name || !allowed.includes(name)) { print('可用壁纸：' + allowed.join(' / '), 'terminal-error'); break; }
            YOS.savePrefs({ wallpaper: name });
            YOS.applyPreferences();
            print('桌面已切换为 ' + name, 'terminal-ok');
            break;
          }
          case 'lock':
            if (YOS.lockScreen) YOS.lockScreen();
            break;
          case 'clear':
            output.innerHTML = '';
            break;
          case 'exit':
          case 'quit':
            ctx.close();
            return;
          case 'sudo':
            print('权限不足：当前用户已经是管理员。', 'terminal-error');
            break;
          case 'rm':
            print('该操作已被阻止。请到文件应用中手动删除文件。', 'terminal-error');
            break;
          default:
            print('指令未识别：' + cmd + '。输入 help 查看可用指令。', 'terminal-error');
        }
        scrollBottom();
      }

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const value = input.value;
          input.value = '';
          command(value);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!cmdHistory.length) return;
          historyIndex = Math.min(cmdHistory.length - 1, historyIndex + 1);
          input.value = cmdHistory[historyIndex];
          setTimeout(() => input.setSelectionRange(input.value.length, input.value.length), 0);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          historyIndex = Math.max(-1, historyIndex - 1);
          input.value = historyIndex >= 0 ? cmdHistory[historyIndex] : '';
        } else if (e.key === 'l' && e.ctrlKey) {
          e.preventDefault();
          output.innerHTML = '';
        }
      });

      body.querySelector('.terminal-screen').addEventListener('click', (e) => {
        if (window.getSelection().toString()) return;
        if (e.target.closest('.terminal-input')) return;
        input.focus();
      });

      banner();
      line('系统时间：' + YOS.formatDate(new Date()) + ' ' + YOS.formatTime(new Date(), true), 'terminal-muted');
      line('');
      ctx.setTitle('终端', 'yuseasekr@yos');
      setTimeout(() => input.focus(), 200);
    }
  });
})();
