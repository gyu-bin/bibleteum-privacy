// Download page v3. Store links, invitation mode, referral and family invite links and today's mark on the week. No scroll-driven animation.
(function () {
  var ua = navigator.userAgent || "";
  var android = /Android/.test(ua);
  var ios = !android && (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  var links = function (name) { return Array.prototype.slice.call(document.querySelectorAll('[data-store="' + name + '"]')); };
  if (ios) links("android").forEach(function (a) { a.hidden = true; });
  if (android) links("ios").forEach(function (a) { a.hidden = true; });
  // On Android the one store shown is the main action, in red like the App Store button on iPhone.
  if (android) links("android").forEach(function (a) { a.classList.add("primary"); });
  if (ios || android) document.getElementById("open").hidden = false;

  // Language (i18n.js picked it): the picker reloads in the chosen language and remembers it on this device.
  var lang = window.BT_LANG || "ko";
  var picker = document.getElementById("lang");
  picker.value = lang;
  picker.addEventListener("change", function () {
    try { localStorage.setItem("bibleteum-lang", picker.value); } catch (e) {}
    var url = new URL(location.href);
    url.searchParams.set("lang", picker.value);
    location.replace(url.toString());
  });
  // Outside Korean the App Store link lets Apple pick the visitor's region, and Google Play opens in their language.
  if (lang !== "ko") links("ios").forEach(function (a) { a.href = "https://apps.apple.com/app/id6827408979"; });
  var playLanguage = { ko: "ko", en: "en", es: "es-419", pt: "pt-BR" }[lang];

  // "?src=share_card" and the like are passed on to the stores so each source is counted apart.
  var src = ((new URLSearchParams(location.search).get("src") || "web").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 40)) || "web";
  var play = "https://play.google.com/store/apps/details?id=com.veruon.app&hl=" + playLanguage + "&referrer=" + encodeURIComponent("utm_source=" + src + "&utm_medium=get_page");
  links("android").forEach(function (a) { a.href = play; });

  // The code card's copy button (referral and family invites).
  function copier(code, prefix, copiedText) {
    var copyButton = document.getElementById(prefix + "-copy");
    var copied = document.getElementById(prefix + "-copied");
    var reset;
    var done = function (ok) {
      copyButton.textContent = ok ? t("복사됨") : t("복사");
      copyButton.classList.toggle("done", ok);
      copied.textContent = ok ? copiedText : t("복사하지 못했어요. 코드를 길게 눌러 복사해 주세요.");
      clearTimeout(reset);
      reset = setTimeout(function () { copyButton.textContent = t("복사"); copyButton.classList.remove("done"); }, 2400);
    };
    var fallback = function () {
      var field = document.createElement("textarea");
      field.value = code;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(field);
      done(ok);
    };
    copyButton.addEventListener("click", function () {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(function () { done(true); }, fallback);
      else fallback();
    });
  }

  // Group invitations show only what is needed to open them.
  var invite = /^#join=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([A-HJ-NP-Z2-9]{6})$/i.exec(location.hash);
  if (src === "group_invite" || location.hash.indexOf("#join=") === 0) {
    document.body.classList.add("invite");
    document.querySelectorAll(".hero-phone, .why, .steps-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
    document.getElementById("title").textContent = t("바이블틈 모임 초대");
    document.querySelector(".intro .lead").textContent = invite
      ? t("초대를 열면 코드가 채워져요. 모임에 들어갈지 앱에서 선택할 수 있어요.")
      : t("초대 링크를 다시 확인하거나 받은 코드를 앱에서 입력해 주세요.");
    var open = document.getElementById("open");
    open.hidden = !invite;
    if (invite) {
      open.href = "veruon://join-group#" + invite[1].toLowerCase() + "." + invite[2].toUpperCase();
      open.textContent = t("바이블틈에서 초대 열기");
      var note = document.getElementById("invitation-note");
      note.textContent = t("앱이 없다면 설치한 뒤 이 초대 링크를 다시 열어 주세요.");
      note.hidden = false;
    }
    translatePage();
    return;
  }

  // Referral links (#ref=CODE): a page of their own with the code, a copy button and three steps.
  var referral = /^#ref=([A-HJ-NP-Z2-9]{6})$/i.exec(location.hash);
  if (src === "referral" || location.hash.indexOf("#ref=") === 0) {
    document.body.classList.add("invite");
    document.querySelectorAll(".hero, .why, .steps-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
    document.querySelector(".top .top-cta").hidden = true;
    var page = document.getElementById("referral");
    page.hidden = false;
    if (!referral) {
      document.getElementById("referral-lead").textContent = t("추천 링크가 올바르지 않아요. 친구에게 링크를 다시 받아 주세요.");
      document.getElementById("referral-card").hidden = true;
      document.getElementById("referral-steps").hidden = true;
      translatePage();
      return;
    }
    var code = referral[1].toUpperCase();
    document.title = t("바이블틈 · 친구 초대 ") + code;
    document.getElementById("referral-code").textContent = code;
    var openReferral = document.getElementById("referral-open");
    openReferral.href = "veruon://referral#" + code;
    openReferral.hidden = !(ios || android);

    copier(code, "referral", t("추천 코드를 복사했어요. 앱에서 붙여 넣어 주세요."));
    translatePage();
    return;
  }

  // 가족 플러스 invites (#family=CODE, PD-521): whose code it is, a way into the app and what to do without it.
  var family = /^#family=([A-HJ-NP-Z2-9]{8})$/i.exec(location.hash);
  if (src === "family" || location.hash.indexOf("#family=") === 0) {
    document.body.classList.add("invite");
    document.querySelectorAll(".hero, .why, .steps-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
    document.querySelector(".top .top-cta").hidden = true;
    document.getElementById("family").hidden = false;
    if (!family) {
      document.getElementById("family-lead").textContent = t("초대 링크가 올바르지 않아요. 초대한 분께 링크를 다시 받아 주세요.");
      ["family-card", "family-steps", "family-note"].forEach(function (id) { document.getElementById(id).hidden = true; });
      translatePage();
      return;
    }
    var familyCode = family[1].toUpperCase();
    var spaced = familyCode.slice(0, 4) + "-" + familyCode.slice(4);
    document.title = t("바이블틈 · 가족 플러스 초대");
    document.getElementById("family-code").textContent = spaced;
    var openFamily = document.getElementById("family-open");
    openFamily.href = "veruon://family#" + familyCode;
    openFamily.hidden = !(ios || android);
    copier(spaced, "family", t("초대 코드를 복사했어요. 앱에서 붙여 넣어 주세요."));
    translatePage();
    return;
  }

  // 바이블틈 PD-562: January 2027 sign-ups get 30 days of Plus. Shown only from 2027-01-01 to 2027-01-31 (Korea time),
  // so the band appears and leaves on its own. ?preview=launch shows it early for checking.
  var giftStart = Date.UTC(2026, 11, 31, 15), giftEnd = Date.UTC(2027, 0, 31, 15);
  if ((Date.now() >= giftStart && Date.now() < giftEnd) || new URLSearchParams(location.search).get("preview") === "launch") document.getElementById("launch-gift").hidden = false;

  // Visits are counted without cookies (Cloudflare Web Analytics), except on invitations.
  var beacon = document.createElement("script");
  beacon.defer = true;
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.setAttribute("data-cf-beacon", '{"token":"6319d248d6c640c9a7d83174a56b2648"}');
  document.body.appendChild(beacon);

  translatePage();

  var weekDays = document.querySelectorAll(".week li");
  var today = weekDays[new Date().getDay()];
  today.classList.add("today");

  // The hero phone plays the day: home → the lock → reading → opened again. Taps on the phone or the labels jump;
  // the pause button stops it. It waits while the page is hidden or the phone is off screen. With reduced motion
  // the screens still change, as a plain fade, but nothing slides, tilts or floats (2026-12-02 사용자 "폰으로 보면 안움직이네").
  var stage = document.querySelector("[data-tilt]");
  if (!stage) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var order = ["home", "shield", "read", "done"];
  var hold = [2600, 2600, 3800, 3000];
  var layers = {};
  stage.querySelectorAll("[data-screen]").forEach(function (el) { layers[el.getAttribute("data-screen")] = el; });
  var dotsButtons = Array.prototype.slice.call(document.querySelectorAll("[data-go]"));
  var pauseButton = document.querySelector("[data-pause]");
  var verses = stage.querySelector("[data-verses]");
  var progress = stage.querySelector("[data-progress]");
  var finish = stage.querySelector("[data-finish]");
  var index = 0, timer = null, pressTimer = null, paused = false, visible = true;

  function press(name) {
    var button = stage.querySelector('[data-press="' + name + '"]');
    if (!button || reduce.matches) return;
    button.classList.add("pressing");
    setTimeout(function () { button.classList.remove("pressing"); }, 420);
  }

  function resetReading() {
    verses.style.transition = "none";
    verses.style.transform = "translateY(0)";
    progress.style.transition = "none";
    progress.style.width = "0%";
    finish.classList.add("off");
  }

  function playReading() {
    var box = verses.parentElement;
    var travel = Math.max(0, verses.scrollHeight - box.clientHeight);
    void verses.offsetHeight;
    var ms = hold[2] - 900;
    verses.style.transition = "transform " + ms + "ms cubic-bezier(.45, 0, .55, 1)";
    verses.style.transform = "translateY(" + (-travel) + "px)";
    progress.style.transition = "width " + ms + "ms linear";
    progress.style.width = "100%";
    setTimeout(function () { if (order[index] === "read") finish.classList.remove("off"); }, ms);
  }

  function show(next) {
    var previous = order[index];
    index = (next + order.length) % order.length;
    var name = order[index];
    Object.keys(layers).forEach(function (key) {
      var el = layers[key];
      el.classList.toggle("on", key === name);
      el.classList.toggle("leave", key === previous && key !== name);
    });
    setTimeout(function () { layers[previous] && layers[previous].classList.remove("leave"); }, 560);
    dotsButtons.forEach(function (b, i) { b.setAttribute("aria-pressed", i === index ? "true" : "false"); });
    if (name === "read") { resetReading(); if (!reduce.matches) setTimeout(playReading, 60); else { finish.classList.remove("off"); progress.style.width = "100%"; } }
    schedule();
  }

  function schedule() {
    clearTimeout(timer); clearTimeout(pressTimer);
    if (paused || !visible || document.hidden) return;
    var name = order[index];
    // Press the button that leads on, just before moving.
    if (name !== "done") pressTimer = setTimeout(function () { press(name); }, hold[index] - 450);
    timer = setTimeout(function () { show(index + 1); }, hold[index]);
  }

  function setPaused(value) {
    paused = value;
    pauseButton.setAttribute("aria-pressed", value ? "true" : "false");
    pauseButton.setAttribute("aria-label", value ? t("자동 넘김 다시 시작") : t("자동 넘김 멈추기"));
    schedule();
  }

  dotsButtons.forEach(function (b) { b.addEventListener("click", function () { show(Number(b.getAttribute("data-go"))); }); });
  pauseButton.addEventListener("click", function () { setPaused(!paused); });
  stage.addEventListener("click", function () { show(index + 1); });
  document.addEventListener("visibilitychange", schedule);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; schedule(); }, { threshold: .15 }).observe(stage);
  }

  // 3D: the phone leans toward a mouse; on touch it follows a finger drag on the phone.
  var phone = stage.querySelector(".phone");
  function tilt(x, y) {
    var r = stage.getBoundingClientRect();
    var dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (r.width / 1.2)));
    var dy = Math.max(-1, Math.min(1, (y - (r.top + r.height / 2)) / (r.height / 1.2)));
    phone.style.setProperty("--ry", (dx * 16).toFixed(2) + "deg");
    phone.style.setProperty("--rx", (-dy * 12).toFixed(2) + "deg");
    stage.style.setProperty("--ry", (dx * 16).toFixed(2) + "deg");
    stage.style.setProperty("--rx", (-dy * 12).toFixed(2) + "deg");
  }
  function untilt() {
    ["--rx", "--ry"].forEach(function (k) { phone.style.removeProperty(k); stage.style.removeProperty(k); });
    stage.classList.remove("dragging");
  }
  if (!reduce.matches) {
    var hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") tilt(e.clientX, e.clientY); });
    hero.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") untilt(); });
    stage.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") { stage.classList.add("dragging"); tilt(e.clientX, e.clientY); } });
    stage.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" && stage.classList.contains("dragging")) tilt(e.clientX, e.clientY); });
    ["pointerup", "pointercancel"].forEach(function (t) { stage.addEventListener(t, function (e) { if (e.pointerType !== "mouse") untilt(); }); });
    if (window.matchMedia("(hover: none)").matches) {
      var scrollTicking = false;
      var lean = function () {
        scrollTicking = false;
        if (stage.classList.contains("dragging")) return;
        var r = stage.getBoundingClientRect();
        var p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - window.innerHeight / 2) / (window.innerHeight / 2)));
        phone.style.setProperty("--ry", (p * -14).toFixed(2) + "deg");
        phone.style.setProperty("--rx", (p * 10).toFixed(2) + "deg");
        stage.style.setProperty("--ry", (p * -14).toFixed(2) + "deg");
        stage.style.setProperty("--rx", (p * 10).toFixed(2) + "deg");
      };
      window.addEventListener("scroll", function () { if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(lean); } }, { passive: true });
      lean();
    }
  }

  show(0);
})();
