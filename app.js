/* =========================================================
   YUSEASEEKER · interactions
   Progressive enhancement only — the page works without JS.
   ========================================================= */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Footer year ---------- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header state ---------- */
  const header = document.getElementById("siteHeader");

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    ticking = false;
  }

  let ticking = false;
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  /* ---------- Mobile menu ---------- */
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");

  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    if (mobileMenu) mobileMenu.hidden = !open;
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", function () {
      setNav(document.body.classList.contains("nav-open") ? false : true);
    });

    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setNav(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");

  if (!("IntersectionObserver" in window) || reduceMotion) {
    revealEls.forEach(function (el) {
      el.classList.add("is-in");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ---------- Active nav link ---------- */
  const sectionLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links > a[href^="#"]')
  );

  if ("IntersectionObserver" in window && sectionLinks.length) {
    const byId = {};
    sectionLinks.forEach(function (link) {
      byId[link.getAttribute("href").slice(1)] = link;
    });

    const sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          sectionLinks.forEach(function (link) {
            link.classList.remove("is-active");
          });
          const active = byId[entry.target.id];
          if (active) active.classList.add("is-active");
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );

    Object.keys(byId).forEach(function (id) {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ---------- Contact form → mailto ---------- */
  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const subject = form.elements.subject.value.trim();
      const message = form.elements.message.value.trim();

      if (!name || !email || !subject || !message) {
        if (status) {
          status.textContent = "称呼、邮箱、想做什么和简述都填一下再发。";
          status.style.color = "#c9a1a1";
        }
        form.reportValidity();
        return;
      }

      const mailSubject = "【合作咨询】" + subject + " — " + name;
      const body = [
        "称呼：" + name,
        "邮箱：" + email,
        "想做什么：" + subject,
        "",
        "项目简述：",
        message,
        "",
        "— 来自 yuseaseeker 官网"
      ].join("\n");

      window.location.href =
        "mailto:yuseaseeker@chengbuwan.com?subject=" +
        encodeURIComponent(mailSubject) +
        "&body=" +
        encodeURIComponent(body);

      if (status) {
        status.textContent = "已打开邮件客户端，确认后再发送。";
        status.style.color = "";
      }
    });
  }
})();
