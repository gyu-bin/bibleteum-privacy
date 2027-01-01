// Church pass sign-up: bibleteum.com/church/#join=CODE. The code stays after '#', so it is not sent to the web server.
// The form and the server calls are the operator site's own (web/usage-admin/shared-pass.js), copied in by export.mjs.
// eslint-disable-next-line import/no-unresolved
import { memberForm, passPeriod, watchTabSession } from "./shared-pass.js";
const byId = id => document.getElementById(id);
const text = (id, value) => { byId(id).textContent = value; };
const page = "https://bibleteum.com/church/";
const codeKey = "bibleteum-church-code";
const nonceKey = "bibleteum-church-nonce";
// Google and Apple go through the pre-registration sign-in function, which already holds their web keys (PD-1184).
const signInStart = "/functions/v1/preorder-2027/start";
const ua = navigator.userAgent;
const android = /Android/i.test(ua);
const apple = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// Google refuses to sign in inside other apps' browsers.
const inApp = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Barcelona|Threads|NAVER\(inapp|Line\/|DaumApps|; wv\)/i.test(ua);
const loginFailed = "로그인을 마치지 못했어요. 다시 시도해 주세요.";

/** The code lives in this tab across sign-in; the address is cleaned so it is not left in the history. */
function takeCode() {
  const fragment = location.hash.slice(1);
  const failed = /(^|[?&#])error=/.test(location.search + location.hash);
  const answer = new URLSearchParams(fragment.startsWith("signin=") ? fragment : "");
  const join = /^(?:join=)?(?:C-)?([A-Z2-9]{6})$/i.exec(fragment);
  let code = join ? join[1].toUpperCase() : "";
  try {
    if (join) sessionStorage.setItem(codeKey, code);
    else code = sessionStorage.getItem(codeKey) ?? "";
  } catch { /* Sign-in reports blocked tab storage itself. */ }
  if (fragment || failed) history.replaceState(null, "", location.pathname + (failed ? "" : location.search));
  return { code, failed, answer: answer.get("signin") ? answer : null };
}

const hash = async value => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))]
  .map(byte => byte.toString(16).padStart(2, "0")).join("");

/** The same call as the app's: the server checks the token's nonce against the one this tab kept. */
async function finishSignIn(auth, answer) {
  const nonce = sessionStorage.getItem(nonceKey);
  sessionStorage.removeItem(nonceKey);
  if (!nonce) return false;
  const { error } = await auth.signInWithIdToken({
    provider: answer.get("signin"), token: answer.get("id_token"), access_token: answer.get("access_token"), nonce,
  });
  return !error;
}

const providerNames = { kakao: "카카오", apple: "Apple", google: "Google" };

function accountLabel(user, includeProvider = true) {
  const profile = user.user_metadata ?? {};
  const provider = providerNames[user.app_metadata?.provider] ?? "바이블틈";
  const identity = (user.email || profile.full_name || profile.name || profile.user_name || "").slice(0, 160);
  if (!identity) return `${provider} 계정`;
  return includeProvider ? `${provider} · ${identity}` : identity;
}

async function main() {
  const { code, failed, answer } = takeCode();
  const show = section => {
    for (const id of ["claim-login", "no-code", "google-help", "claim-confirm", "claim-success"]) byId(id).hidden = id !== section;
    scrollTo(0, 0);
  };
  // Without the QR or link there is no church to join, so there is nothing to sign in for.
  if (!code) { text("claim-status", ""); show("no-code"); return; }
  const response = await fetch("config.json", { cache: "no-store" });
  if (!response.ok) throw new Error("configuration");
  const config = await response.json();
  const client = globalThis.supabase.createClient(config.url, config.key, {
    auth: { flowType: "pkce", storage: sessionStorage, storageKey: "bibleteum-church-session" },
  });
  const signedIn = !answer || await finishSignIn(client.auth, answer).catch(() => false);
  const providers = [...document.querySelectorAll("[data-provider]")];
  // The Android app has no Apple sign-in, so a pass registered with it could not be used there.
  document.querySelector("[data-provider=apple]").hidden = android;
  byId("android-note").hidden = android || apple;

  let user, dispose, done = false, rendered = false, message = failed || !signedIn ? loginFailed : "";
  const setBusy = value => { for (const button of providers) button.disabled = value; };

  function finished(_, result) {
    done = true;
    text("claim-status", "");
    text("claim-next", result.early
      ? new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" }).format(new Date(result.starts)) + "부터 플러스를 쓸 수 있어요."
      : "플러스를 바로 쓸 수 있어요.");
    text("done-church", result.church);
    text("done-period", passPeriod(result));
    text("done-account", accountLabel(user, !android));
    // The pass belongs to this sign-in: another one in the app is another account, without the pass.
    const provider = user.app_metadata?.provider;
    if (providerNames[provider]) {
      text("same-title", `앱에서도 ${providerNames[provider]}로 로그인해 주세요`);
      byId("same-login").dataset.login = provider;
    }
    byId("done-event").hidden = !result.early;
    byId("done-overlap").hidden = !result.plusActive;
    show("claim-success");
    byId("claim-success-title").focus();
  }

  function render(session) {
    const next = session?.user?.is_anonymous ? undefined : session?.user;
    if (done || (rendered && user?.id === next?.id)) return;
    rendered = true;
    user = next;
    dispose?.();
    dispose = undefined;
    text("claim-status", message);
    message = "";
    show(user ? "claim-confirm" : "claim-login");
    if (!user) return;
    text("claim-account", accountLabel(user));
    dispose = memberForm(client, user.id, code, finished);
  }
  const reconcile = watchTabSession(client.auth, render, () => {
    render(null);
    text("claim-status", "로그인 상태를 확인하지 못했어요. 페이지를 새로 열어 주세요.");
  });

  // The download page handles Google Play availability. Channel membership is optional.
  if (apple) byId("install").href = "https://apps.apple.com/kr/app/id6827408979";
  else if (android && byId("add-channel")) {
    byId("add-channel").hidden = false;
    byId("install").classList.remove("main");
    const receipt = byId("claim-success");
    receipt.classList.add("android-pass");
    receipt.querySelector(".pass-details")?.append(byId("same-login"));
  }
  const link = page + "#join=" + code;
  if (/KAKAOTALK/i.test(ua)) {
    byId("open-outside").href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(link);
    byId("open-outside").hidden = false;
  }
  byId("copy-link").onclick = async event => {
    const button = event.currentTarget;
    try { await navigator.clipboard.writeText(link); button.textContent = "링크를 복사했어요"; }
    catch { button.textContent = "교회에서 받은 링크를 길게 눌러 복사해 주세요"; }
  };
  byId("help-back").onclick = () => show("claim-login");

  for (const button of providers) {
    button.onclick = async () => {
      const provider = button.dataset.provider;
      if (provider === "google" && inApp) { text("claim-status", ""); show("google-help"); return; }
      setBusy(true);
      try {
        if (provider !== "kakao") {
          const nonce = crypto.randomUUID();
          sessionStorage.setItem(nonceKey, nonce);
          location.assign(config.url + signInStart + "?church=1&provider=" + provider + "&nonce=" + await hash(nonce));
          return;
        }
        const { error } = await client.auth.signInWithOAuth({ provider, options: {
          redirectTo: new URL("./", location.href.split(/[?#]/)[0]).href, queryParams: { scope: "profile_nickname" },
        } });
        if (error) throw error;
      } catch {
        text("claim-status", "로그인 화면을 열지 못했어요. 다시 시도해 주세요.");
        setBusy(false);
      }
    };
  }
  // Coming back with the browser's back button restores the page as it was left: buttons off.
  addEventListener("pageshow", event => { if (event.persisted) setBusy(false); });
  byId("claim-signout").onclick = async () => {
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw error;
      await reconcile();
    } catch { text("claim-status", "로그아웃하지 못했어요. 다시 시도해 주세요."); }
  };
}

// A second QR can open in the same tab, changing only the fragment.
addEventListener("hashchange", () => location.reload());
void main().catch(() => text("claim-status", "페이지를 열지 못했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요."));
