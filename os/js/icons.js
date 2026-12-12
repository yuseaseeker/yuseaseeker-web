/* =========================================================
   欲海星辰 OS · Icon system
   A hand-drawn line icon set. No external dependencies.
   ========================================================= */
(function () {
  const paths = {
    files: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4.2l1.8 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10h17"/>',
    browser: '<circle cx="12" cy="12" r="8.5"/><path d="M3.7 9.2h16.6M3.7 14.8h16.6"/><path d="M12 3.5c2.1 2.3 3.1 5.2 3.1 8.5s-1 6.2-3.1 8.5c-2.1-2.3-3.1-5.2-3.1-8.5s1-6.2 3.1-8.5Z"/>',
    writer: '<path d="M5 3.8h9l5 5v11.4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.8a1 1 0 0 1 1-1Z"/><path d="M14 3.8v5h5M7.5 13h8M7.5 16.5h5.5"/>',
    sheets: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9.2h17M3.5 14.5h17M9 9.2V20M15 9.2V20"/>',
    slides: '<rect x="3.5" y="4.5" width="17" height="12" rx="2"/><path d="M12 16.5v3M8.5 21h7M8 9.5l2.6 2.6L15.5 7"/>',
    notes: '<path d="M5 4.5h14a1 1 0 0 1 1 1v9l-5 5H5a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z"/><path d="M15 19.5v-5h5M7.5 9h9M7.5 12.5h6"/>',
    calendar: '<rect x="3.5" y="5.2" width="17" height="15.3" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/><path d="M7.7 13h.1M12 13h.1M16.3 13h.1M7.7 16.6h.1M12 16.6h.1"/>',
    calculator: '<rect x="5" y="3.2" width="14" height="17.6" rx="2.5"/><path d="M7.8 7.2h8.4v3.2H7.8zM8 14h.1M12 14h.1M16 14h.1M8 17.4h.1M12 17.4h.1M16 17.4h.1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.35a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.65 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.65a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.65a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.35 9v.03a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z"/>',
    terminal: '<rect x="3" y="4.2" width="18" height="15.6" rx="2.4"/><path d="m7.4 9 3 3-3 3M12.6 15.4h4"/>',
    launcher: '<rect x="4" y="4" width="6" height="6" rx="1.4"/><rect x="14" y="4" width="6" height="6" rx="1.4"/><rect x="4" y="14" width="6" height="6" rx="1.4"/><rect x="14" y="14" width="6" height="6" rx="1.4"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.4 4.4"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="1.8"/>',
    restore: '<path d="M8 8V5.8A1.8 1.8 0 0 1 9.8 4h8.4A1.8 1.8 0 0 1 20 5.8v8.4a1.8 1.8 0 0 1-1.8 1.8H16"/><rect x="4" y="8" width="12" height="12" rx="1.8"/>',
    chevronLeft: '<path d="m14.5 5-7 7 7 7"/>',
    chevronRight: '<path d="m9.5 5 7 7-7 7"/>',
    chevronDown: '<path d="m5 9 7 7 7-7"/>',
    arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4.5 6.5h15M9 6.5V4.2h6v2.3M6.7 6.5l.8 13h9l.8-13M10 10.3v5.8M14 10.3v5.8"/>',
    download: '<path d="M12 3.5v11M7.5 10.5l4.5 4.5 4.5-4.5M4 17v2.5h16V17"/>',
    upload: '<path d="M12 14.5v-11M7.5 7.5 12 3l4.5 4.5M4 17v2.5h16V17"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-1.5 5.6M20 4.5V11h-6.5"/>',
    home: '<path d="m3.5 10.8 8.5-7 8.5 7M5.5 9.5v10h13v-10M9.5 19.5v-5h5v5"/>',
    star: '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
    bookmark: '<path d="M6.5 4.5h11a1 1 0 0 1 1 1v15l-6.5-4.2-6.5 4.2v-15a1 1 0 0 1 1-1Z"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14v3"/>',
    wifi: '<path d="M3.5 9.2a13 13 0 0 1 17 0M6.7 12.5a8.4 8.4 0 0 1 10.6 0M9.8 15.8a3.8 3.8 0 0 1 4.4 0"/><circle cx="12" cy="19" r=".8" fill="currentColor" stroke="none"/>',
    battery: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><rect x="5" y="9.5" width="10" height="5" rx=".8" fill="currentColor" stroke="none"/>',
    volume: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
    moon: '<path d="M20.5 14.3A8.7 8.7 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8Z"/>',
    clock: '<circle cx="12" cy="12" r="8.7"/><path d="M12 7.2V12l3.4 2"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>',
    more: '<circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.9 0-1.6-1.4-1.9-1.4-3.3 0-1.1.9-1.9 2.1-1.9h2.1A4.1 4.1 0 0 0 21 9.8C21 6 17 3 12 3Z"/><circle cx="7.5" cy="10" r=".9" fill="currentColor" stroke="none"/><circle cx="10" cy="6.8" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="7.2" r=".9" fill="currentColor" stroke="none"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="8.7" cy="9.4" r="1.5"/><path d="m4.5 17 4.8-4.6 3.5 3.3 2.6-2.4 4.1 3.9"/>',
    info: '<circle cx="12" cy="12" r="8.7"/><path d="M12 11v5.2M12 7.8v.2"/>',
    sparkle: '<path d="M12 3.5c.5 4.5 2.4 6.4 6.8 7-4.4.6-6.3 2.5-6.8 7-.5-4.5-2.4-6.4-6.8-7 4.4-.6 6.3-2.5 6.8-7Z"/><path d="M19 16.5c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5Z"/>',
    bloom: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c0-3.5-1.4-5.3-3.7-5.3-2.1 0-3.1 2.7-.7 5.1M12 14.2c0 3.5 1.4 5.3 3.7 5.3 2.1 0 3.1-2.7.7-5.1M9.8 12c-3.5 0-5.3-1.4-5.3-3.7 0-2.1 2.7-3.1 5.1-.7M14.2 12c3.5 0 5.3 1.4 5.3 3.7 0 2.1-2.7 3.1-5.1.7"/>',
    book: '<path d="M4 5.2c3.1-.8 5.8-.2 8 2v13c-2.2-2.2-4.9-2.8-8-2zM20 5.2c-3.1-.8-5.8-.2-8 2v13c2.2-2.2 4.9-2.8 8-2z"/>',
    present: '<rect x="3.5" y="3.5" width="17" height="12" rx="1.8"/><path d="M12 15.5v3M8.5 21h7M10 7.7l4 2.3-4 2.3z"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    pause: '<path d="M8 5.5v13M16 5.5v13"/>',
    bold: '<path d="M7 4.5h6.2a3.7 3.7 0 0 1 0 7.4H7zM7 11.9h7a3.8 3.8 0 0 1 0 7.6H7z"/>',
    italic: '<path d="M10 4.5h8M6 19.5h8M14.5 4.5 9.5 19.5"/>',
    underline: '<path d="M6.5 4v7a5.5 5.5 0 0 0 11 0V4M4.5 20h15"/>',
    strike: '<path d="M4.5 12h15M16.3 7.5C15.6 5.6 14 4.5 11.7 4.5c-2.8 0-4.6 1.5-4.6 3.6 0 2 1.7 3.3 4.7 3.9M7.8 16.2c.6 2 2.3 3.3 4.8 3.3 2.9 0 4.7-1.5 4.7-3.6 0-.7-.2-1.3-.6-1.9"/>',
    alignLeft: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>',
    alignCenter: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>',
    alignRight: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
    listUl: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>',
    listOl: '<path d="M9 6h11M9 12h11M9 18h11M4 5h1v3M3.5 8H5.5M3.5 11.5c1.1 0 1.6.6 1.6 1.3 0 .9-.9 1.2-1.6 1.7h1.7M3.5 16c1.4 0 2 .6 2 1.4 0 .9-.7 1.5-2 1.5-.9 0-1.4-.3-1.7-.8"/>',
    quote: '<path d="M9.5 6.5c-3 1.4-4.5 3.8-4.5 7h4.5v5H4.5v-5M19.5 6.5c-3 1.4-4.5 3.8-4.5 7h4.5v5h-5v-5"/>',
    link: '<path d="M9.5 14.5 14.5 9M8.2 17.8l-1.5 1.5a3.7 3.7 0 0 1-5.2-5.2l3.1-3.1a3.7 3.7 0 0 1 5.2 0M15.8 6.2l1.5-1.5a3.7 3.7 0 0 1 5.2 5.2l-3.1 3.1a3.7 3.7 0 0 1-5.2 0"/>',
    undo: '<path d="M9 7 4 12l5 5M4 12h9a6 6 0 0 1 6 6v.5"/>',
    redo: '<path d="m15 7 5 5-5 5M20 12h-9a6 6 0 0 0-6 6v.5"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    filePlus: '<path d="M5 3.8h8.5L19 9.3v10.9H5zM13.5 3.8v5.5H19"/><path d="M12 12v5M9.5 14.5h5"/>',
    folderOpen: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4.2l1.8 2h6a2 2 0 0 1 2 2v1.5M3 10.8h18l-2.6 8.4H4.8z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5.5H4.5V6H10"/>',
    wifiOff: '<path d="M3 3l18 18M8.5 12.6a6 6 0 0 1 2.7-.9M15.6 12.6c.5.2 1 .4 1.4.7M4 9.3a13 13 0 0 1 4-2.2M13 5.2a13 13 0 0 1 7 4.1M10 15.8a3.8 3.8 0 0 1 4 0M12 19h.1"/>',
    bluetooth: '<path d="M12 2.5v19l6-5-12-9 12-5-6 5"/>',
    focus: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    bell: '<path d="M6 9.5a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6ZM10 19a2 2 0 0 0 4 0"/>',
    eye: '<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.4"/>',
    type: '<path d="M4.5 6V4.2h15V6M12 4.2v15.6M8.5 19.8h7"/>',
    chevronUp: '<path d="m5 15 7-7 7 7"/>',
    power: '<path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/>',
    minusCircle: '<circle cx="12" cy="12" r="8.7"/><path d="M8 12h8"/>',
    table: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9.5h17M9.5 9.5V20M15 9.5V20"/>',
    textAlign: '<path d="M4 6h16M4 10h12M4 14h16M4 18h8"/>',
    cloud: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10.4a4.1 4.1 0 0 1-.7 8.1Z"/>',
    duplicate: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    command: '<path d="M8 9V7a3 3 0 1 0-3 3h3zM8 15v2a3 3 0 1 1-3-3h3zM15 8h2a3 3 0 1 0-3-3v3zM16 15h-2v3a3 3 0 1 0 3-3zM8 9h8v6H8z"/>',
    winStart: '<path d="M3.4 3.4h7.4v7.4H3.4zM13.2 3.4h7.4v7.4h-7.4zM3.4 13.2h7.4v7.4H3.4zM13.2 13.2h7.4v7.4h-7.4z" fill="currentColor" stroke="none"/>',
    taskView: '<rect x="3.5" y="6.5" width="11" height="12" rx="1.6"/><path d="M7.5 3.5h11a2 2 0 0 1 2 2v11"/>',
    folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4.2l1.8 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    cut: '<circle cx="6.2" cy="6.2" r="2.6"/><circle cx="6.2" cy="17.8" r="2.6"/><path d="m8.4 8 11 11M8.4 16 19.4 5"/>',
    paste: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3.6h6V5M9 11h6M9 15h6"/>',
    rename: '<path d="M4 20h4.2L20 8.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8z"/><path d="m14.5 6.5 3 3"/>',
    properties: '<circle cx="12" cy="12" r="8.7"/><path d="M12 11v5.2M12 7.8v.2"/>',
    shield: '<path d="M12 3 5 5.8v5.4c0 4.4 3 7.6 7 9.6 4-2 7-5.2 7-9.6V5.8z"/><path d="m9 11.6 2.2 2.2 4-4.4"/>',
    pin: '<path d="M9 3.5h6l-.8 5.2 3.3 3.1-4.1.9L12 20l-1.4-7.3-4.1-.9 3.3-3.1z"/>',
    plane: '<path d="M21 12 3.5 19l5-7-5-7z"/><path d="M8.5 12H21"/>',
    edit: '<path d="M4 20h4.2L20 8.2a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8z"/>',
    sort: '<path d="M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3"/>',
    display: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20h6M12 16.5V20"/>',
    personalize: '<circle cx="12" cy="12" r="8.7"/><path d="M12 3.5c2.2 2.4 3.3 5.3 3.3 8.5s-1.1 6.1-3.3 8.5c-2.2-2.4-3.3-5.3-3.3-8.5S9.8 5.9 12 3.5Z"/><path d="M3.7 9.4h16.6M3.7 14.6h16.6"/>',
    network: '<circle cx="12" cy="12" r="2.2"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.6 19.4a10.5 10.5 0 0 1 0-14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/>',
    apps: '<rect x="4" y="4" width="4.2" height="4.2" rx="1"/><rect x="9.9" y="4" width="4.2" height="4.2" rx="1"/><rect x="15.8" y="4" width="4.2" height="4.2" rx="1"/><rect x="4" y="9.9" width="4.2" height="4.2" rx="1"/><rect x="9.9" y="9.9" width="4.2" height="4.2" rx="1"/><rect x="15.8" y="9.9" width="4.2" height="4.2" rx="1"/><rect x="4" y="15.8" width="4.2" height="4.2" rx="1"/><rect x="9.9" y="15.8" width="4.2" height="4.2" rx="1"/><rect x="15.8" y="15.8" width="4.2" height="4.2" rx="1"/>'
  };

  function icon(name, className) {
    const body = paths[name] || paths.sparkle;
    return '<svg class="icon ' + (className || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function logo(size) {
    const s = size || 32;
    return '<img class="brand-logo" src="assets/logo-mark.png" width="' + s + '" height="' + s + '" alt="" aria-hidden="true" draggable="false">';
  }

  window.YOS = window.YOS || {};
  YOS.icon = icon;
  YOS.logo = logo;
  YOS.icons = paths;
})();
