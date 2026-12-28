import { addDays, koreanDay, quoteFor, quoteSummary, termFor } from "./church-quote.js";
const el = id => document.getElementById(id);
const dates = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" });
const date = value => dates.format(new Date(value));
const longDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });
const koreanTime = value => new Date(Date.parse(value) + 9 * 3_600_000).toISOString().slice(0,16);

export function passPeriod({ starts, ends }) {
  const first = Date.parse(starts), last = Date.parse(ends) - 1;
  if (koreanTime(starts).endsWith("T00:00") && koreanTime(ends).endsWith("T00:00")) {
    // 2027년 1월 1일 – 1월 31일: the year is said again only when it changes.
    const from = longDate.format(first), to = longDate.format(last);
    return from === to ? from : from + " – " + (from.slice(0, 5) === to.slice(0, 5) ? to.slice(6) : to);
  }
  // Older contracts can start or end at an arbitrary time.
  return koreanTime(starts).replace("T", " ") + " – " + koreanTime(ends).replace("T", " ") + " (한국 시간)";
}

const messages = {
  invalid: "교회 코드를 다시 확인해 주세요.", disabled: "아직 이용권 등록을 시작하지 않았어요.",
  full: "남은 자리가 없어요. 교회 담당자에게 문의해 주세요.", expired: "계약 기간이 끝났어요.",
  not_started: "이용 시작 7일 전부터 등록할 수 있어요.", already_assigned: "이미 다른 교회 이용권을 쓰고 있어요.",
  rate_limited: "요청이 많아요. 한 시간 후 다시 시도해 주세요.", revoked: "등록이 해제됐어요. 교회 담당자에게 문의해 주세요.",
  confirm_again: "등록 정보가 바뀌었어요. 코드를 다시 확인해 주세요.", bad_name: "이름을 20자 이내로 입력해 주세요.",
};
export async function sharedRequest(client, op, args = {}) {
  const { data, error } = await client.rpc("church_shared_pass", { op, args });
  if (error || !data) throw new Error("church request failed");
  return data;
}

export function memberForm(client, user, initial, finished) {
  const form = el("shared-form"), code = el("join-code"), name = el("member-name"), consent = el("member-consent");
  const status = el("claim-status"), submit = el("member-submit");
  let contract, busy = false, active = true;
  form.reset();
  code.value = initial;
  function update() {
    el("shared-code").hidden = !!contract;
    el("shared-info").hidden = !contract;
    el("change-code").hidden = !contract;
    submit.disabled = busy || (contract ? !consent.checked || !name.value.trim() : !/^(?:c-)?[a-z2-9]{6}$/i.test(code.value.trim()));
    submit.textContent = !contract ? "교회 확인하기" : "이용권 받기";
    el("change-code").disabled = busy;
    code.disabled = name.disabled = consent.disabled = busy;
    el("claim-signout").disabled = busy;
  }
  function reset() {
    contract = undefined;
    consent.checked = false;
    name.value = "";
    update();
  }
  el("change-code").onclick = () => { reset(); code.focus(); };
  form.oninput = update;
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || submit.disabled || !active) return;
    busy = true;
    update();
    status.textContent = "확인 중이에요.";
    try {
      const args = { code: code.value.trim().toUpperCase().replace(/^C-/, "") };
      if (contract) Object.assign(args, { id: contract.id, church: contract.church, ends: contract.ends,
        user, name: name.value.trim(), version: "church-v1", consent: consent.checked });
      const result = await sharedRequest(client, contract ? "join" : "preview", args);
      if (!active) return;
      status.textContent = "";
      if (result.status === "registered") {
        finished(result.church + " · 바이블틈 플러스 " + passPeriod(result), result);
      } else if (result.status === "ready") {
        contract = result;
        el("shared-church").textContent = result.church;
        el("shared-period").textContent = passPeriod(result);
        el("shared-early").hidden = !result.early;
        el("shared-overlap").hidden = !result.plusActive;
        el("shared-recipient").textContent = result.church + " 이용권 담당자";
      } else {
        if (result.status !== "bad_name") reset();
        status.textContent = result.status === "not_started" && result.registrationOpensAt
          ? koreanTime(result.registrationOpensAt).replace("T", " ") + " (한국 시간)부터 등록할 수 있어요."
          : messages[result.status] || "등록 정보를 다시 확인해 주세요.";
      }
    } catch {
      if (active) status.textContent = "연결을 확인하고 다시 시도해 주세요.";
    } finally {
      busy = false;
      if (active) update();
    }
  };
  update();
  if (initial && !submit.disabled) form.requestSubmit();
  return () => { active = false; form.reset(); form.onsubmit = null; };
}

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}
export function rosterCsv(members, early = false) {
  const rows = members.map(m => [m.name, date(m.registered), early ? "사전 등록" : "이용 중"]);
  return "\uFEFF" + [["이름","등록일","이용 상태"], ...rows].map(row => row.map(value =>
    '"' + value.replace(/^([\s]*[=+@-])/, "'$1").replaceAll('"','""') + '"').join(",")).join("\r\n");
}
function download(href, file) {
  const a = node("a"); a.href = href; a.download = file; a.click();
}
function action(title, run) {
  const b = node("button", title, "secondary");
  b.type = "button";
  b.onclick = async () => {
    b.disabled = true;
    try { await run(); }
    catch { window.alert("처리하지 못했어요. 계정과 연결 상태를 확인한 후 새로고침해 주세요."); }
    finally { b.disabled = false; }
  };
  return b;
}
// Members register at bibleteum.com/church/ (web/church), not on this operator site.
export const joinLink = code => "https://bibleteum.com/church/#join=" + code;
async function paintQr(qr, href) {
  // Served from node_modules by config.mjs, including in the static export.
  // eslint-disable-next-line import/no-unresolved
  const {toQR} = await import("./toqr.js");
  const pixels = toQR(href), side = Math.sqrt(pixels.length);
  qr.width = qr.height = (side+8)*12;
  const ctx = qr.getContext("2d");
  ctx.fillStyle="white"; ctx.fillRect(0,0,qr.width,qr.height); ctx.fillStyle="black";
  pixels.forEach((v,i)=>{if(v)ctx.fillRect((4+i%side)*12,(4+Math.floor(i/side))*12,12,12);});
}
function qrCanvas() {
  const qr = node("canvas"); qr.setAttribute("aria-label","교회 등록 QR 코드");
  return qr;
}
const copyCode = c => action("코드 복사",()=>navigator.clipboard.writeText("C-" + c.code));
const copyLink = c => action("등록 링크 복사",()=>navigator.clipboard.writeText(joinLink(c.code)));

/** The contract that was just made, with its code and QR already open. */
export function drawIssued(root, c) {
  const qr = qrCanvas();
  const tools = node("div", undefined, "actions");
  tools.append(copyCode(c), copyLink(c), action("QR 저장",()=>download(qr.toDataURL(),"교회등록.png")));
  root.replaceChildren(node("h2", c.church), node("p", c.limit + "명 · " + passPeriod(c)),
    node("strong", "C-" + c.code, "shared-code"), qr, tools);
  paintQr(qr, joinLink(c.code)).catch(() => { qr.replaceWith(node("p", "QR을 만들지 못했어요. 새로고침한 뒤 아래 교회에서 다시 열어 주세요.")); });
}

export function drawShared(root, contracts, modify) {
  root.replaceChildren();
  const past = node("details");
  for (const c of contracts) {
    const card = node("section", undefined, "report shared-card");
    const ended = Date.parse(c.ends) <= Date.now();
    const heading = node("h2", c.church);
    const early = c.early ?? Date.parse(c.starts) > Date.now();
    if (ended) { past.append(node("p", c.church + " · " + passPeriod(c))); continue; }
    card.append(heading, node("p", passPeriod(c)));
    root.append(card);
    if (early) {
      const opens = Date.parse(c.starts) - 7 * 86_400_000;
      card.append(node("p", opens > Date.now() ? date(opens) + "부터 사전 등록 가능" : "사전 등록 중"));
      card.append(node("p", c.eventGroup ? "행사 통독 모임이 연결됐어요. 등록한 성도가 앱에서 직접 참여할 수 있어요."
        : "담당자는 교회 이용권을 등록하거나 기존 플러스로 앱에서 행사 통독 모임을 만들 수 있어요."));
    }
    const count = node("div", undefined, "shared-count");
    count.append(node("strong", c.members.length + "명 등록"), node("span", c.limit + "명 중 · " + (c.limit-c.members.length) + "자리 남음"));
    const bar = node("progress"); bar.max = c.limit; bar.value = c.members.length;
    const tools = node("div", undefined, "actions");
    const search = node("input"); search.placeholder = "이름 검색"; search.type = "search";
    const list = node("div");
    function render() {
      list.replaceChildren();
      for (const m of c.members.filter(m => m.name.includes(search.value.trim()))) {
        const row = node("div",undefined,"shared-person");
        row.append(node("strong",m.name + (m.manager ? " · 담당자" : "")),node("small",date(m.registered)+" 등록"));
        if (c.operator) row.append(action(m.manager ? "담당자 해제" : "담당자로 지정", () => {
          if (confirm(m.manager ? m.name+"님은 이제 명단을 볼 수 없어요. 담당자에서 해제할까요?"
            : m.name+"님이 이 교회의 등록 명단을 보고 회수할 수 있게 돼요. 담당자로 지정할까요?"))
            return modify("manager",{ id:c.id, seat:m.manager ? null : m.id });
        }));
        row.append(
          action("회수", () => {
            if (confirm(m.name+"님의 이용권을 회수할까요? 이 계약에 다시 등록할 수 없어요."))
              return modify("revoke",{ id:c.id, seat:m.id });
          }));
        list.append(row);
      }
      if (!list.childElementCount) list.append(node("p", c.members.length ? "찾는 이름이 없어요." : "아직 등록한 분이 없어요."));
    }
    search.oninput = render;
    render();
    const qr = qrCanvas(); qr.hidden = true;
    const save = action("QR 저장",()=>download(qr.toDataURL(),"교회등록.png")); save.hidden = true;
    const rotate = action("코드 변경",()=> {
      if(confirm("기존 코드와 QR은 사용할 수 없게 돼요. 등록한 분들은 그대로 유지됩니다.")) return modify("rotate",{id:c.id});
    });
    const roster = action("명단 저장",()=>download("data:text/csv;charset=utf-8,"+encodeURIComponent(rosterCsv(c.members, early)),"교회등록명단.csv"));
    const invite = node("div", undefined, "shared-invite");
    if (c.operator) {
      tools.append(copyCode(c), copyLink(c), action("QR 보기",async()=>{
        await paintQr(qr, joinLink(c.code));
        qr.hidden = save.hidden = !qr.hidden;
      }), save, rotate);
      invite.append(node("strong", "C-" + c.code, "shared-code"), tools, qr);
    } else {
      // A contact opens this page to hand out the code, so the QR is already there.
      const share = copyLink(c);
      share.className = "";
      tools.append(share, copyCode(c), save);
      qr.hidden = save.hidden = false;
      paintQr(qr, joinLink(c.code)).catch(() => { qr.hidden = save.hidden = true; });
      const change = node("details");
      change.append(node("summary", "코드가 밖으로 알려졌나요?"),
        node("p", "코드를 바꾸면 지금 코드와 QR로는 더 등록할 수 없어요. 이미 등록한 분은 그대로예요."), rotate);
      invite.append(node("p", "성도에게 QR이나 링크를 보내 주세요"), qr, node("strong", "C-" + c.code, "shared-code"), tools, change);
    }
    card.append(count,bar,invite);
    if (c.operator) {
      const fields = node("details");
      fields.append(node("summary","인원 · 기간 늘리기"));
      const input = (title,value,type) => {
        const label=node("label",title), field=node("input"); field.type=type; field.value=value;
        label.append(field); fields.append(label); return field;
      };
      const seats = input("계약 인원 (증원)",c.limit,"number");
      seats.min = c.limit;
      seats.max = 1000;
      seats.required = true;
      const legacy = c.legacy ?? true;
      const start = koreanDay(Date.parse(c.starts));
      const last = legacy ? koreanTime(c.ends) : koreanDay(Date.parse(c.ends) - 1);
      const ends = input(legacy ? "종료 일시 (한국 시간)" : "종료일 (해당 일 포함)", last, legacy ? "datetime-local" : "date");
      ends.min = last;
      if (!legacy) ends.max = addDays(start, 364);
      else {
        const cap = koreanTime(new Date(Date.parse(c.starts) + 365 * 86_400_000).toISOString());
        ends.max = cap > last ? cap : last;
      }
      ends.required = true;
      const estimate = node("p");
      fields.append(estimate);
      function check() {
        const limit = Number(seats.value);
        const term = !legacy && termFor(start, ends.value);
        const quote = term && quoteFor(limit, term.days);
        const manualQuote = limit >= 300 && (limit !== c.limit || ends.value !== last);
        estimate.textContent = !seats.validity.valid || !ends.validity.valid
          ? "인원과 기간은 늘릴 수만 있어요. 최대 1,000자리, 365일까지예요."
          : quote ? "변경 후 전체 기간 기준 · " + quoteSummary(quote)
          : "기존 계약은 별도 정산해 주세요.";
        return {limit, term, manualQuote};
      }
      seats.oninput = ends.oninput = check;
      check();
      fields.append(action("계약 변경 저장",()=>{
        const { limit, term, manualQuote } = check();
        if (!seats.reportValidity() || !ends.reportValidity()) return;
        const end = ends.value === last ? c.ends : legacy ? ends.value + ":00+09:00" : term.ends;
        if (confirm("인원·기간 변경과 추가 정산을 확인했나요?")) return modify("edit", {
          id:c.id, limit, ends:end, manualQuote,
        });
      }));
      card.append(fields);
    }
    const title = node("div", undefined, "shared-roster-title");
    title.append(node("h3","등록 명단"), roster);
    card.append(title);
    if (c.members.length) card.append(search);
    card.append(list);
    if (c.operator && c.manager && !c.members.some(m => m.manager)) {
      card.append(node("p","등록 명단에 없는 계정이 담당자로 지정돼 있어요."), action("담당자 해제",()=>{
        if (confirm("이 계정은 더 이상 명단을 볼 수 없어요. 담당자에서 해제할까요?")) return modify("manager",{id:c.id,seat:null});
      }));
    }
  }
  if (past.childElementCount) {
    past.prepend(node("summary","기간이 끝난 이용권 " + past.childElementCount + "건"));
    root.append(past);
  }
}

// Supabase broadcasts across tabs. The claim page uses sessionStorage, so only
// this tab's session may choose the account shown or clear its roster.
export function watchTabSession(auth, render, onError) {
  let revision = 0;
  async function reconcile() {
    const request = ++revision;
    try {
      const { data, error } = await auth.getSession();
      if (error) throw error;
      if (request === revision) render(data.session);
    } catch {
      if (request === revision) onError();
    }
  }
  // Leave the SDK callback before acquiring its auth lock again.
  auth.onAuthStateChange(() => { setTimeout(reconcile, 0); });
  return reconcile;
}
