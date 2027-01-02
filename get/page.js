// Download page v4 (2026-12-17). Store links, invitation mode, referral and family invite links, the lock band demo,
// the feature tabs and today's mark on the week. No scroll-driven animation.
(function () {
  var ua = navigator.userAgent || "";
  // While Google Play is still reviewing the first release. Set to false once it is open. The church page also uses this download flow.
  var androidSoon = false;
  var android = /Android/.test(ua);
  var ios = !android && (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  var links = function (name) { return Array.prototype.slice.call(document.querySelectorAll('[data-store="' + name + '"]')); };
  if (ios) links("android").forEach(function (a) { a.hidden = true; });
  if (android) links("ios").forEach(function (a) { a.hidden = true; });
  // On Android the one store shown is the main action, in red like the App Store button on iPhone.
  if (android && !androidSoon) links("android").forEach(function (a) { a.classList.add("primary"); });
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
  // A second invitation can reuse the same tab without loading the document.
  // Rebuild the visible code, copy handler and app link together, including on history navigation.
  var initialHash = location.hash;
  function checkInvite() {
    if (location.hash === initialHash) return;
    if (/^(family|referral|group_invite)$/.test(src) || [initialHash, location.hash].some(function (hash) {
      return /^#(family|ref|join)=/i.test(hash);
    })) location.reload();
  }
  window.addEventListener("hashchange", checkInvite);
  window.addEventListener("pageshow", checkInvite);
  var play = "https://play.google.com/store/apps/details?id=com.veruon.app&hl=" + playLanguage + "&referrer=" + encodeURIComponent("utm_source=" + src + "&utm_medium=get_page");
  // Until Google Play opens, the Android button shows how to hear about it: the KakaoTalk channel (Korean only).
  var channelUrl = "https://pf.kakao.com/_sbkDX/friend", channelDialog = null;
  var showChannel = function (event) {
    if (!window.HTMLDialogElement) return; // old browsers follow the link to the channel
    event.preventDefault();
    if (!channelDialog) {
      channelDialog = document.createElement("dialog");
      channelDialog.className = "soon-dialog";
      channelDialog.setAttribute("aria-labelledby", "soon-title");
      channelDialog.innerHTML = '<h2 id="soon-title">안드로이드는 곧 열려요</h2><p>카톡 채널을 추가하면<br>열렸을 때 알려 드려요.</p>'
        + '<a class="store talk" href="' + channelUrl + '" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6C6.6 3.6 2.3 7 2.3 11.2c0 2.7 1.8 5.1 4.5 6.4l-.9 3.4c-.1.4.3.7.6.4l4-2.7c.5.1 1 .1 1.5.1 5.4 0 9.7-3.4 9.7-7.6S17.4 3.6 12 3.6z"/></svg><b>카톡으로 오픈 알림 받기</b></a>'
        + '<button type="button">닫기</button>';
      channelDialog.querySelector("button").addEventListener("click", function () { channelDialog.close(); });
      channelDialog.addEventListener("click", function (e) { if (e.target === channelDialog) channelDialog.close(); });
      document.body.appendChild(channelDialog);
    }
    channelDialog.showModal();
  };
  links("android").forEach(function (a) {
    if (!androidSoon) { a.href = play; return; }
    if (lang === "ko") {
      a.href = channelUrl;
      a.setAttribute("aria-haspopup", "dialog");
      a.querySelector("small").textContent = "조금만 기다려 주세요";
      a.addEventListener("click", showChannel);
      return;
    }
    a.removeAttribute("href");
    a.setAttribute("role", "link");
    a.setAttribute("aria-disabled", "true");
    a.classList.add("soon");
    a.querySelector("small").textContent = "조금만 기다려 주세요";
  });
  var waitingForPlay = android && androidSoon;
  if (androidSoon) document.querySelector("#get p").textContent = ios
    ? t("App Store에서 무료로 받을 수 있어요.")
    : t("안드로이드도 거의 다 왔어요. 곧 만나요!");

  function showInstallStep(id) {
    if (!waitingForPlay) return;
    var step = document.getElementById(id).querySelector("li");
    step.querySelector("b").textContent = t("안드로이드 출시 준비 중");
    step.querySelector("span").textContent = t("링크를 보관해 두세요. Google Play에 출시되면 앱을 설치하고 로그인해 주세요.");
  }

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
    document.querySelectorAll(".stage, .band, .why, .steps-section, .features-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
    // The closing #get section is hidden here. Its shortcut would erase #join.
    document.querySelector(".top .top-cta").hidden = true;
    document.getElementById("title").textContent = t("바이블틈 모임 초대");
    document.querySelector(".hero-copy .lead").textContent = invite
      ? t("초대를 열면 코드가 채워져요. 모임에 들어갈지 앱에서 선택할 수 있어요.")
      : t("초대 링크를 다시 확인하거나 받은 코드를 앱에서 입력해 주세요.");
    var open = document.getElementById("open");
    open.hidden = !invite;
    if (invite) {
      open.href = "veruon://join-group#" + invite[1].toLowerCase() + "." + invite[2].toUpperCase();
      open.textContent = t("바이블틈에서 초대 열기");
      var note = document.getElementById("invitation-note");
      note.textContent = waitingForPlay
        ? t("안드로이드 출시 준비 중이에요. 앱이 없다면 Google Play 출시 후 설치하고 이 링크를 다시 열어 주세요.")
        : t("앱이 없다면 설치한 뒤 이 초대 링크를 다시 열어 주세요.");
      note.hidden = false;
    }
    translatePage();
    return;
  }

  // Referral links (#ref=CODE): a page of their own with the code, a copy button and three steps.
  var referral = /^#ref=([A-HJ-NP-Z2-9]{6})$/i.exec(location.hash);
  if (src === "referral" || location.hash.indexOf("#ref=") === 0) {
    document.body.classList.add("invite");
    document.querySelectorAll(".hero, .why, .steps-section, .features-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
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
    showInstallStep("referral-steps");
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
    document.querySelectorAll(".hero, .why, .steps-section, .features-section, .contents, .compare, .together, .closing").forEach(function (el) { el.hidden = true; });
    document.querySelector(".top .top-cta").hidden = true;
    document.getElementById("family").hidden = false;
    if (!family) {
      document.getElementById("family-lead").textContent = t("초대 링크가 올바르지 않아요. 초대한 분께 링크를 다시 받아 주세요.");
      ["family-card", "family-steps", "family-note"].forEach(function (id) { document.getElementById(id).hidden = true; });
      translatePage();
      return;
    }
    showInstallStep("family-steps");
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
  weekDays[new Date().getDay()].classList.add("today");

  // App screens are simulator captures in Korean. A language gets its own folder once its captures exist.
  var shots = { ko: "app-ko", en: "app-en", es: "app-es", pt: "app-pt" }[lang] || "app-ko";
  var shot = function (name) { return shots + "/" + name + ".jpg?v=20261231"; };
  document.querySelectorAll("img[data-shot]").forEach(function (img) { img.src = shot(img.getAttribute("data-shot")); });

  // The band acts out the app's one loop: locked → read → open. The phone shows the home screen, then reading
  // finished; 틈이 hops when it changes.
  var band = document.getElementById("band"), bandButton = document.getElementById("band-btn"), peek = document.getElementById("peek");
  var bandTitle = document.getElementById("band-title"), bandSub = document.getElementById("band-sub"), heroScreen = document.getElementById("hero-screen");
  new Image().src = shot("done");
  bandButton.addEventListener("click", function () {
    var open = !band.classList.contains("open");
    band.classList.toggle("open", open);
    bandTitle.textContent = t(open ? "잠긴 앱이 열렸어요" : "인스타그램과 유튜브가 잠겨 있어요");
    bandSub.textContent = t(open ? "오늘 읽은 말씀은 이번 주 칸에 채워졌어요" : "오늘 말씀을 읽으면 다시 열려요");
    bandButton.textContent = t(open ? "다시 잠그기" : "말씀 읽고 열어 보기");
    heroScreen.src = shot(open ? "done" : "home");
    peek.classList.remove("hop"); void peek.offsetWidth; peek.classList.add("hop");
  });

  // Feature tabs: the phone shows the picked screen; on phones the picked one's line shows above it.
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".feature-list [role=tab]"));
  var featureScreen = document.getElementById("feature-screen"), aiMock = document.getElementById("ai-mock"), caption = document.getElementById("feature-caption");
  function pickTab(tab, focus) {
    tabs.forEach(function (other) { other.setAttribute("aria-selected", String(other === tab)); other.tabIndex = other === tab ? 0 : -1; });
    var name = tab.getAttribute("data-screen"), ai = name === "ai";
    aiMock.hidden = !ai;
    featureScreen.hidden = ai;
    if (!ai) featureScreen.src = shot(name);
    caption.textContent = tab.querySelector("span").textContent;
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    if (tab.getAttribute("data-screen") !== "ai") new Image().src = shot(tab.getAttribute("data-screen"));
    tab.addEventListener("click", function () { pickTab(tab); });
    tab.addEventListener("keydown", function (e) {
      var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      pickTab(tabs[(i + step + tabs.length) % tabs.length], true);
    });
  });
  pickTab(tabs[0]);
})();
