// Operator quotes use Korean calendar dates. The database stores [starts, ends).
const DAY = 86_400_000;
const KST = 9 * 3_600_000;

export const won = amount => amount.toLocaleString("ko-KR") + "원";
export const koreanDay = (time = Date.now()) => new Date(time + KST).toISOString().slice(0, 10);

function midnight(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return NaN;
  const time = Date.parse(day + "T00:00:00+09:00");
  return Number.isFinite(time) && koreanDay(time) === day ? time : NaN;
}

export function addDays(day, days) {
  const time = midnight(day) + days * DAY;
  if (!Number.isFinite(time) || time + KST >= Date.UTC(10000, 0, 1)) return "";
  return koreanDay(time);
}

export function termFor(first, last) {
  const from = midnight(first), until = midnight(last) + DAY;
  const days = (until - from) / DAY;
  if (!Number.isInteger(days) || days < 1 || days > 365) return null;
  return {
    starts: new Date(from).toISOString(), ends: new Date(until).toISOString(), days,
    registration: koreanDay(from - 7 * DAY),
  };
}

export function quoteFor(size, days) {
  if (!Number.isSafeInteger(size) || size < 1 || size > 2_147_483_647 || !Number.isInteger(days) || days < 1 || days > 365) return null;
  const seats = Math.max(15, size);
  // A started hundred won rounds up once per seat, before the marginal discount.
  const hundreds = Math.ceil(Math.max(0, days - 14) * 60 / 100);
  const fee = hundreds * 100;
  const discount = hundreds * (10 * Math.max(0, Math.min(99, seats) - 29) + 15 * Math.max(0, seats - 99));
  const base = 2_000 * seats, extra = fee * seats;
  return { seats, days, base, extra, discount, total: base + extra - discount };
}

export function quoteSummary(quote) {
  return quote.seats.toLocaleString("ko-KR") + "자리 · " + quote.days + "일 · " + won(quote.total);
}
