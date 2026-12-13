import { promoMessages, resolvePromoMarker, parsePromoMarker } from "./promos";
import { inviteBroadcastCard } from "./referral";
import { comebackCard, personalize } from "./comeback";
import { q, one } from "./db";
import { push, broadcast, narrowcast, type Narrow } from "./line";
import * as M from "./messages";
import { logTouch } from "./crm";

// Segments: who to talk to, built from what the clinic already knows (channel, treatments, spend,
// last visit). Campaigns go out over LINE only to clients who agreed to marketing and still follow the OA.

export type Filters = {
  sources?: string[];
  /** catalog ids: has had any of these */
  treated?: number[];
  /** catalog ids: has never had any of these */
  notTreated?: number[];
  /** has had any treatment in this catalog category (e.g. กระตุ้นคอลลาเจน) */
  treatedCat?: string;
  /** no treatment in at least N days (only clients treated before) */
  lapsedDays?: number;
  /** treated within the last N days */
  recentDays?: number;
  minSpend?: number;
  minVisits?: number;
  /** became a client within the last N days */
  newDays?: number;
  /** nothing booked from today on */
  noUpcoming?: boolean;
  /** has had a skin treatment, or asked about skin (lead interest) */
  skin?: boolean;
  /** only those who can receive a LINE campaign */
  reachableOnly?: boolean;
  /** not in any campaign created, nor sent a recall, in the last N days (no double messages) */
  quietDays?: number;
};

/** Words that mean a lead asked about skin work. */
export const SKIN_RE = "ผิว|สกิน|skin|booster|บูสเตอร์|vitaran|ไวทาราน|rejuran|รีจูรัน|\\mpn\\M|รูขุมขน|ฝ้า|microneedle|ไมโครนีดเดิ้ล|หน้าใส";

export const SEGMENT_ROLES = ["BM", "MK"];
export const SEND_ROLES = ["BM"];

/** Turns filters into SQL. Every value is a bind parameter. */
function where(f: Filters, now: Date, params: unknown[]) {
  const w: string[] = [];
  const p = (v: unknown) => { params.push(v); return `$${params.length}`; };
  if (f.sources?.length) w.push(`coalesce(x.source, 'unknown') = any(${p(f.sources)}::text[])`);
  if (f.treated?.length) w.push(`exists (select 1 from treatments t where t.client_id = x.id and t.catalog_id = any(${p(f.treated)}::bigint[]))`);
  if (f.treatedCat) w.push(`exists (select 1 from treatments t join catalog k on k.id = t.catalog_id where t.client_id = x.id and k.category = ${p(f.treatedCat)})`);
  if (f.notTreated?.length) w.push(`not exists (select 1 from treatments t where t.client_id = x.id and t.catalog_id = any(${p(f.notTreated)}::bigint[]))`);
  if (f.lapsedDays) w.push(`x.last_visit is not null and x.last_visit < ${p(new Date(now.getTime() - f.lapsedDays * 864e5).toISOString())}`);
  if (f.recentDays) w.push(`x.last_visit >= ${p(new Date(now.getTime() - f.recentDays * 864e5).toISOString())}`);
  if (f.minSpend) w.push(`x.spend >= ${p(f.minSpend)}`);
  if (f.minVisits) w.push(`x.visits >= ${p(f.minVisits)}`);
  if (f.newDays) w.push(`x.created_at >= ${p(new Date(now.getTime() - f.newDays * 864e5).toISOString())}`);
  if (f.noUpcoming) w.push(`not exists (select 1 from appointments a where a.client_id = x.id and a.start_at >= ${p(now.toISOString())} and a.status not in ('cancelled','no_show'))`);
  if (f.skin) w.push(`(exists (select 1 from treatments t join catalog k on k.id = t.catalog_id where t.client_id = x.id and (k.category in ('สกินบูสเตอร์','ผิว') or k.aftercare_key in ('skinbooster','microneedle')))
    or exists (select 1 from leads l where l.client_id = x.id and l.interest ~* ${p(SKIN_RE)}))`);
  if (f.reachableOnly) w.push("x.reachable");
  if (f.quietDays) {
    const since = p(new Date(now.getTime() - f.quietDays * 864e5).toISOString());
    w.push(`not exists (select 1 from campaign_recipients r join campaigns k on k.id = r.campaign_id where r.client_id = x.id and k.created_at > ${since})
      and not exists (select 1 from touchpoints t where t.client_id = x.id and t.kind = 'recall' and t.created_at > ${since})`);
  }
  return w.length ? `where ${w.join(" and ")}` : "";
}

const BASE = `
  select c.id, c.name, c.display_name, c.phone, c.source, c.created_at, c.line_user_id, c.followed,
    (select max(t.done_at) from treatments t where t.client_id = c.id) as last_visit,
    (select count(distinct (t.done_at at time zone 'Asia/Bangkok')::date)::int from treatments t where t.client_id = c.id) as visits,
    (select coalesce(sum(p.amount), 0)::float from payments p where p.client_id = c.id and p.voided_at is null and p.method <> 'wallet') as spend,
    (c.line_user_id is not null and c.followed and coalesce((select k.granted from consents k where k.client_id = c.id and k.type = 'marketing'
      order by k.created_at desc, k.id desc limit 1), false)) as reachable
  from clients c`;

export async function segmentMembers(f: Filters, now = new Date(), limit = 5000) {
  const params: unknown[] = [];
  const w = where(f, now, params);
  return q(`select * from (${BASE}) x ${w} order by x.spend desc, x.id desc limit ${Math.min(limit, 5000)}`, params);
}

export async function segmentCounts(f: Filters, now = new Date()) {
  const params: unknown[] = [];
  const w = where(f, now, params);
  const r = await one(`select count(*)::int as total, count(*) filter (where x.reachable)::int as reachable, coalesce(sum(x.spend), 0)::float as spend from (${BASE}) x ${w}`, params);
  return { total: Number(r!.total), reachable: Number(r!.reachable), spend: Number(r!.spend) };
}

/** Reads filters from a form / query string. Unknown keys are ignored. */
export function filtersFrom(get: (k: string) => string | null, getAll: (k: string) => string[]): Filters {
  const n = (k: string) => { const v = Number(get(k)); return v > 0 ? Math.round(v) : undefined; };
  const ids = (k: string) => getAll(k).map(Number).filter((x) => x > 0);
  const f: Filters = {
    sources: getAll("source").filter(Boolean), treated: ids("treated"), notTreated: ids("not_treated"), treatedCat: get("treated_cat") || undefined,
    lapsedDays: n("lapsed"), recentDays: n("recent"), minSpend: n("min_spend"), minVisits: n("min_visits"), newDays: n("new"), quietDays: n("quiet"),
    noUpcoming: get("no_upcoming") === "on" || get("no_upcoming") === "1", skin: get("skin") === "on" || get("skin") === "1", reachableOnly: get("reachable") === "on" || get("reachable") === "1",
  };
  for (const k of Object.keys(f) as (keyof Filters)[]) { const v = f[k]; if (v === undefined || v === false || (Array.isArray(v) && !v.length)) delete f[k]; }
  return f;
}

export function filtersQuery(f: Filters) {
  const p = new URLSearchParams();
  f.sources?.forEach((s) => p.append("source", s));
  f.treated?.forEach((s) => p.append("treated", String(s)));
  f.notTreated?.forEach((s) => p.append("not_treated", String(s)));
  if (f.treatedCat) p.set("treated_cat", f.treatedCat);
  const map: [keyof Filters, string][] = [["lapsedDays", "lapsed"], ["recentDays", "recent"], ["minSpend", "min_spend"], ["minVisits", "min_visits"], ["newDays", "new"], ["quietDays", "quiet"]];
  for (const [k, qk] of map) if (f[k]) p.set(qk, String(f[k]));
  if (f.noUpcoming) p.set("no_upcoming", "1");
  if (f.skin) p.set("skin", "1");
  if (f.reachableOnly) p.set("reachable", "1");
  return p.toString();
}

/** Creates a campaign for the reachable members and sends the first batch. The scheduler sends the rest. */
export async function createCampaign(o: { name: string; filters: Filters; message: string; withBooking: boolean; staffId: number | null; segmentId?: number | null; now?: Date; images?: string[] }) {
  ({ images: o.images, message: o.message } = await resolvePromoMarker(o.images ?? [], o.message, o.now));
  const message = o.message.trim().slice(0, 1000);
  if (!message) throw new Error("empty_message");
  const members = (await segmentMembers(o.filters, o.now)).filter((m) => m.reachable);
  if (!members.length) throw new Error("no_recipients");
  const c = await one(`insert into campaigns(segment_id, name, filters, message, with_booking, recipients, created_by, images) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [o.segmentId ?? null, o.name.trim().slice(0, 120) || "แคมเปญ", JSON.stringify(o.filters), message, o.withBooking, members.length, o.staffId,
      JSON.stringify((o.images ?? []).filter((u) => /^https:\/\//.test(u) || u.startsWith("promo:") || u.startsWith("comeback:") || u === "invite:friends").slice(0, 4))]);
  const id = Number(c!.id);
  await q("insert into campaign_recipients(campaign_id, client_id) select $1, unnest($2::bigint[]) on conflict do nothing", [id, members.map((m) => m.id)]);
  await sendCampaignBatch(50, id);
  return { id, recipients: members.length };
}

/** Every friend of the OA (LINE broadcast). One request; LINE de-duplicates a retry with the same key. */
export async function createBroadcast(o: { name: string; message: string; withBooking: boolean; staffId: number | null; images?: string[]; reach?: number | null; narrow?: Narrow | null; now?: Date }) {
  ({ images: o.images, message: o.message } = await resolvePromoMarker(o.images ?? [], o.message, o.now));
  const message = o.message.trim().slice(0, 1000);
  if (!message) throw new Error("empty_message");
  const pm = parsePromoMarker(o.images);
  const invite = (o.images ?? []).includes("invite:friends");
  const pmExtras = pm ? (o.images ?? []).filter((u) => /^https:\/\//.test(u)).slice(0, 3) : [];
  const imgs = invite ? ["invite:friends"] : pm ? [...(o.images ?? []).filter((u) => u.startsWith("promo:")).slice(0, 1), ...pmExtras] : (o.images ?? []).filter((u) => /^https:\/\//.test(u)).slice(0, 4);
  const narrow = o.narrow && (o.narrow.max || o.narrow.gender || o.narrow.ageFrom || o.narrow.ageTo || o.narrow.excludeAudience) ? o.narrow : null;
  const est = narrow?.max ? Math.min(narrow.max, Number(o.reach) || narrow.max) : Math.max(0, Number(o.reach) || 0);
  const c = await one(`insert into campaigns(name, filters, message, with_booking, recipients, created_by, images, kind) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [o.name.trim().slice(0, 120) || "บรอดแคสต์", JSON.stringify(narrow ? { narrow } : {}), message, o.withBooking, est, o.staffId, JSON.stringify(imgs), narrow ? "narrowcast" : "broadcast"]);
  const id = Number(c!.id);
  const msgs = invite ? [{ type: "text", text: message }, inviteBroadcastCard()] : pm ? [{ type: "text", text: message }, ...pmExtras.map((u) => M.image(u, u.replace(/\.jpg$/, "-p.jpg"))), ...promoMessages(pm.promo, pm.left)]
    : [...imgs.map((u) => M.image(u, u.replace(/\.jpg$/, "-p.jpg"))), M.broadcastText(message, o.withBooking)];
  if (narrow) {
    const rid = await narrowcast(msgs, narrow, `ncast:${id}`);
    await q("update campaigns set line_request_id = $2 where id = $1", [id, rid]);
  } else {
    await broadcast(msgs, `bcast:${id}`);
    await q("update campaigns set sent = recipients where id = $1", [id]);
  }
  return { id };
}

/** Pictures first, then the text (with the booking button). One push = one message off the OA quota. */
export function campaignMessages(userId: string, r: { message: string; with_booking: boolean; campaign_id: unknown; images?: unknown; name?: string | null; last_visit?: string | Date | null }) {
  // win-back: personal text ({ชื่อ}, {ห่าง}) in a card with the gift, own booking link and the invite button (lib/comeback.ts)
  if (Array.isArray(r.images) && r.images.some((u) => typeof u === "string" && u.startsWith("comeback:")))
    return [comebackCard(userId, personalize(r.message, r.name, r.last_visit), Number(r.campaign_id))];
  // a promo campaign: the text, then the promo card with its "กดรับสิทธิ์" button (lib/promos.ts)
  if (Array.isArray(r.images) && r.images.includes("invite:friends")) return [{ type: "text", text: r.message }, inviteBroadcastCard()];
  const pm = parsePromoMarker(r.images);
  if (pm) {
    const extras = (Array.isArray(r.images) ? r.images : []).filter((u): u is string => typeof u === "string" && /^https:\/\//.test(u)).slice(0, 3);
    return [{ type: "text", text: r.message }, ...extras.map((u) => M.image(u, u.replace(/\.jpg$/, "-p.jpg"))), ...promoMessages(pm.promo, pm.left)];
  }
  const imgs = (Array.isArray(r.images) ? r.images : []).filter((u): u is string => typeof u === "string" && /^https:\/\//.test(u)).slice(0, 4);
  return [...imgs.map((u) => M.image(u, u.replace(/\.jpg$/, "-p.jpg"))), M.campaign(userId, r.message, r.with_booking, Number(r.campaign_id))];
}

/** Sends up to `limit` pending messages (all campaigns, or one). Consent is re-checked at send time. */
export async function sendCampaignBatch(limit = 200, campaignId?: number) {
  const rows = await q(`
    select r.campaign_id, r.client_id, c.line_user_id, c.followed, k.message, k.with_booking, k.images,
      coalesce(c.name, c.display_name) as name, (select max(t.done_at) from treatments t where t.client_id = c.id) as last_visit,
      (select g.granted from consents g where g.client_id = c.id and g.type = 'marketing' order by g.created_at desc, g.id desc limit 1) as mk
    from campaign_recipients r join campaigns k on k.id = r.campaign_id join clients c on c.id = r.client_id
    where r.sent_at is null ${campaignId ? "and r.campaign_id = $2" : ""} order by r.campaign_id limit $1`, campaignId ? [limit, campaignId] : [limit]);
  let sent = 0;
  const one_ = async (r: (typeof rows)[number]) => {
    const ok = r.line_user_id && r.followed && r.mk === true;
    try {
      if (ok) await push(r.line_user_id, campaignMessages(r.line_user_id, r as any), `camp:${r.campaign_id}:${r.client_id}`);
      await q("update campaign_recipients set sent_at = now() where campaign_id = $1 and client_id = $2", [r.campaign_id, r.client_id]);
      if (ok) { await logTouch(Number(r.client_id), "out", "campaign", String(r.campaign_id), "system"); sent++; }
    } catch (e) { console.error("[campaign] push", r.campaign_id, r.client_id, e); }
  };
  for (let i = 0; i < rows.length; i += 10) await Promise.all(rows.slice(i, i + 10).map(one_));
  if (rows.length) await q(`update campaigns k set sent = (select count(*) from campaign_recipients r where r.campaign_id = k.id and r.sent_at is not null)
    where k.id = any($1::bigint[])`, [[...new Set(rows.map((r) => Number(r.campaign_id)))]]);
  return sent;
}

/** Results: bookings made within 14 days and revenue within 30 days of each message. */
/** Broadcasts have no recipient list, so they are measured by who pressed the button (it posts BROADCAST_ASK into the chat). */
export const BROADCAST_ASK = "สนใจโปรนี้ ขอจองคิวค่ะ";

export async function campaignResults(limit = 20) {
  return q(`
    with pressed as (
      select k.id as campaign_id, t.client_id, min(t.created_at) as at from campaigns k
      join touchpoints t on t.direction = 'in' and t.kind = 'message' and (t.body like $2 or t.body ~ '(รับสิทธิ์|^ชวนเพื่อน$|^โปรเดือนนี้$)')
        and t.created_at between k.created_at and k.created_at + interval '14 days'
      where k.kind in ('broadcast','narrowcast') group by 1, 2),
    resp as ( -- everyone who wrote to the clinic within 48 h of the broadcast (pressed a button or typed a question)
      select k.id as campaign_id, t.client_id, min(t.created_at) as at from campaigns k
      join touchpoints t on t.direction = 'in' and t.kind = 'message' and t.created_at between k.created_at and k.created_at + interval '48 hours'
      where k.kind in ('broadcast','narrowcast') group by 1, 2)
    select k.id, k.name, k.created_at, k.recipients, k.sent, k.message, k.kind, k.line_request_id, k.filters,
      (select count(*)::int from pressed where pressed.campaign_id = k.id) as replied,
      (select count(*)::int from resp where resp.campaign_id = k.id) as engaged,
      case when k.kind in ('broadcast','narrowcast') then
        (select count(distinct resp.client_id)::int from resp join appointments a on a.client_id = resp.client_id
          where resp.campaign_id = k.id and a.created_at between resp.at and resp.at + interval '14 days' and a.status <> 'cancelled')
      else (select count(distinct r.client_id)::int from campaign_recipients r join appointments a on a.client_id = r.client_id
        where r.campaign_id = k.id and r.sent_at is not null and a.created_at between r.sent_at and r.sent_at + interval '14 days' and a.status <> 'cancelled') end as booked,
      case when k.kind in ('broadcast','narrowcast') then
        (select coalesce(sum(p.amount), 0)::float from resp join payments p on p.client_id = resp.client_id
          where resp.campaign_id = k.id and p.voided_at is null and p.created_at between resp.at and resp.at + interval '30 days')
      else (select coalesce(sum(p.amount), 0)::float from campaign_recipients r join payments p on p.client_id = r.client_id
        where r.campaign_id = k.id and r.sent_at is not null and p.voided_at is null and p.created_at between r.sent_at and r.sent_at + interval '30 days') end as revenue
    from campaigns k order by k.id desc limit $1`, [limit, `%${BROADCAST_ASK}%`]);
}
