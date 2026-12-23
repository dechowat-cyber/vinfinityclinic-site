import { q, one } from "./db";
import { captureSlip } from "./slips";
import { getSettings, ClinicSettings, saveSettings } from "./settings";
import { upsertClientByLine, markInbound, logTouch, recordConsent, consentState, getClientByLine } from "./crm";
import { setStatus, availableSlots, reschedule, SlotTakenError } from "./booking";
import { parseSource, applySource, ensureRefCode } from "./source";
import { notifyStaff, alertCare } from "./notify";
import { addDays, todayBkk } from "./time";
import * as line from "./line";
import * as M from "./messages";
import * as FR from "./faceReport";
import { promoReply, promoForWelcome } from "./promos";
import { parts, minutes } from "./time";

export function isOpen(s: ClinicSettings, now = new Date()) {
  const p = parts(now);
  const h = s.hours[p.weekday];
  if (!h || s.closedDates.includes(p.date)) return false;
  const m = minutes(p.time);
  return m >= minutes(h.open) && m < minutes(h.close);
}

type Ev = Record<string, any>;
type Out = { replyToken: string; messages: line.Msg[] };

/** Handles one LINE event and returns what to reply (sending is done by the caller). */
export async function handleEvent(ev: Ev, now = new Date(), s?: ClinicSettings): Promise<Out | null> {
  s = s ?? (await getSettings());
  const src = ev.source || {};

  // Bot added to a group: remember it as a candidate staff group (BM confirms in settings).
  if (ev.type === "join" && src.groupId) {
    await q(`insert into settings(key, value) values ('candidate_group', $1)
             on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify({ groupId: src.groupId, at: now })]);
    return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ระบบ Vinfinity พร้อมแจ้งเตือนในกลุ่มนี้แล้ว ให้ผู้จัดการสาขากดยืนยันกลุ่มในหน้าตั้งค่าของระบบค่ะ" }] };
  }
  // Staff sales form (screenshot) posted in the staff or management group: read, re-check, add to the money report.
  if (ev.type === "message" && ev.message?.type === "image" && src.groupId && (src.groupId === s.execGroupId || src.groupId === s.staffGroupId)) {
    await formFromGroup(ev, src.groupId, s);
    return null;
  }
  if (src.type !== "user" || !src.userId) return null; // ignore other group chatter
  const userId = src.userId as string;

  if (ev.type === "unfollow") {
    await q("update clients set followed = false where line_user_id = $1", [userId]);
    return null;
  }

  if (ev.type === "follow") {
    const prof = await line.profile(userId);
    const c = await upsertClientByLine(userId, prof ?? {});
    await markInbound(c.id);
    await logTouch(c.id, "in", "follow");
    const msgs = [...M.welcome(s), M.bookingPrompt(userId), ...(await promoForWelcome(c.id, now).catch(() => []))] as line.Msg[];
    await logTouch(c.id, "out", "welcome");
    return { replyToken: ev.replyToken, messages: msgs };
  }

  const c = (await getClientByLine(userId)) ?? (await upsertClientByLine(userId, (await line.profile(userId)) ?? {}));

  if (ev.type === "postback") {
    const p = new URLSearchParams(ev.postback?.data || "");
    if (p.get("consent")) {
      const type = p.get("consent") === "marketing" ? "marketing" : "data";
      const yes = p.get("v") === "1";
      await recordConsent(c.id, type, yes, s.consentVersion);
      await logTouch(c.id, "in", `consent_${type}_${yes ? "yes" : "no"}`);
      if (type === "data" && yes) {
        const resume = await FR.resumeAfterConsent(c.id, now);
        if (resume) return { replyToken: ev.replyToken, messages: resume };
      }
      if (type === "data") return { replyToken: ev.replyToken, messages: yes ? [M.marketingAsk()] : [M.declinedDataReply(), M.marketingAsk()] };
      return { replyToken: ev.replyToken, messages: [M.thanksMarketing(yes), M.bookingPrompt(userId)] };
    }
    if (p.get("menu") === "book") return { replyToken: ev.replyToken, messages: [M.bookingPrompt(userId)] };
    if (p.get("menu") === "report") return { replyToken: ev.replyToken, messages: await startFR(c.id, s, now, "richmenu") };
    if (p.get("fr") === "a") return { replyToken: ev.replyToken, messages: await FR.answerFaceReport(c.id, String(p.get("k")), Number(p.get("v")), now) };
    if (p.get("menu") === "my") return { replyToken: ev.replyToken, messages: [M.myPrompt(userId)] };
    if (p.get("menu") === "card") return { replyToken: ev.replyToken, messages: [M.cardPrompt(userId)] };
    if (p.get("rsvp")) {
      const { rsvp } = await import("./events");
      const r = await rsvp(Number(p.get("rsvp")), c.id, p.get("a") === "yes");
      await logTouch(c.id, "in", "event_rsvp", `${p.get("rsvp")}:${r.status}`);
      const when = r.event ? ` (${new Date(r.event.starts_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })})` : "";
      const text = r.status === "going" ? `ยืนยันที่นั่งของคุณใน ${r.event!.title}${when} แล้วค่ะ แล้วพบกันนะคะ 🙏`
        : r.status === "waitlist" ? `ที่นั่ง ${r.event!.title} เต็มแล้วค่ะ เราใส่ชื่อคุณไว้ในรายชื่อสำรอง ถ้ามีที่ว่างจะแจ้งทันทีนะคะ`
        : r.status === "declined" ? "รับทราบค่ะ ไว้โอกาสหน้านะคะ" : r.status === "past" ? "งานนี้จบไปแล้วค่ะ ไว้พบกันงานหน้านะคะ" : "ขออภัยค่ะ คำเชิญนี้สำหรับสมาชิกที่ได้รับเชิญเท่านั้น";
      if (r.status === "going") await notifyStaff(`🎟️ มีสมาชิกยืนยันร่วม ${r.event!.title} · ${process.env.APP_URL || ""}/staff/loyalty`, `rsvp:${p.get("rsvp")}:${c.id}`).catch(() => {});
      return { replyToken: ev.replyToken, messages: [{ type: "text", text }] };
    }
    if (p.get("resched") && c.language === "en") {
      await logTouch(c.id, "in", "appt_reschedule_request", String(p.get("resched")));
      await notifyStaff(`🔁 ลูกค้าต่างชาติขอเลื่อนนัด ตอบในแชท LINE (ภาษาอังกฤษ) · ${process.env.APP_URL || ""}/staff/clients/${c.id}`, `resch-en:${p.get("resched")}:${now.toISOString().slice(0, 13)}`).catch(() => {});
      return { replyToken: ev.replyToken, messages: [{ type: "text", text: "Of course. Which day and time would suit you? Our team will reply here shortly (open daily 10:00–19:00, closed Tuesdays)." }] };
    }
    if (p.get("resched")) {
      const a = await one(`select * from appointments where id = $1 and client_id = $2 and status in ('booked','confirmed')`, [Number(p.get("resched")), c.id]);
      if (!a) return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ไม่พบนัดนี้แล้วค่ะ ดูนัดล่าสุดได้ที่เมนู นัดของฉัน นะคะ" }] };
      return { replyToken: ev.replyToken, messages: [M.reschedOptions(a.id, await nextFreeSlots(s, now, a.doctor), userId)] };
    }
    if (p.get("resched_to")) {
      try {
        const newId = await reschedule(Number(p.get("resched_to")), c.id, String(p.get("t")), s, now);
        const appt = await one("select * from appointments where id = $1", [newId]);
        await logTouch(c.id, "in", "appt_reschedule", `${p.get("resched_to")} -> ${newId}`);
        return { replyToken: ev.replyToken, messages: [M.confirmation(appt as any, s, userId)] };
      } catch (e) {
        const msg = e instanceof SlotTakenError ? "เวลานี้เพิ่งถูกจองไปค่ะ" : "เลื่อนนัดไม่สำเร็จค่ะ";
        return { replyToken: ev.replyToken, messages: [{ type: "text", text: `${msg} ลองเลือกเวลาอื่นได้ที่เมนู นัดของฉัน นะคะ` }] };
      }
    }
    if (p.get("care")) {
      const tid = Number(p.get("t")) || null;
      if (p.get("care") === "ok") { await logTouch(c.id, "in", "aftercare_ok", String(tid)); return { replyToken: ev.replyToken, messages: [M.careOk()] }; }
      await q("insert into care_requests(client_id, treatment_id) values ($1,$2)", [c.id, tid]);
      await logTouch(c.id, "in", "aftercare_ask", String(tid));
      await alertCare(c.id, "ลูกค้าขอให้คุณหมอดูอาการหลังทำ (รอรูป)");
      return { replyToken: ev.replyToken, messages: M.careAsk(isOpen(s, now), s) };
    }
    if (p.get("csat")) {
      const score = Math.max(1, Math.min(5, Number(p.get("csat")) || 0));
      const tr = await one("update treatments set csat_score = $3, csat_at = now() where id = $1 and client_id = $2 and csat_score is null returning id, name", [Number(p.get("t")), c.id, score]);
      if (!tr) return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ได้รับคะแนนแล้วค่ะ ขอบคุณนะคะ" }] };
      await logTouch(c.id, "in", "csat", String(score));
      if (score <= 3) {
        await q("insert into issues(client_id, level, source, summary, owner_role) values ($1,'L2','csat',$2,'DR')", [c.id, `CSAT ${score}/5 หลังทำ ${tr.name}`]);
        await notifyStaff(`มีเรื่องต้องดูแล: ลูกค้าให้คะแนน CSAT ${score}/5 · เปิดดูในระบบ ${process.env.APP_URL || ""}/staff/care`, `csat-${tr.id}`);
      }
      const code = score >= 4 ? await ensureRefCode(c.id) : null;
      return { replyToken: ev.replyToken, messages: [M.csatThanks(score, code)] };
    }
    if (p.get("appt") === "confirm") {
      const a = await one(`select * from appointments where id = $1 and client_id = $2`, [Number(p.get("id")), c.id]);
      if (!a || !["booked", "confirmed"].includes(a.status)) {
        return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ไม่พบนัดนี้แล้วค่ะ ดูนัดล่าสุดได้ที่เมนู นัดของฉัน นะคะ" }] };
      }
      await setStatus(a.id, "confirmed", "confirmed_at");
      await logTouch(c.id, "in", "appt_confirm", String(a.id));
      if (c.language === "en") { const { enTime } = await import("./apptCard"); return { replyToken: ev.replyToken, messages: [{ type: "text", text: `Thank you for confirming. See you at ${enTime(new Date(a.start_at))} — please arrive 10 minutes early.` }] }; }
      return { replyToken: ev.replyToken, messages: [M.confirmedReply(a as any)] };
    }
    return null;
  }

  if (ev.type === "message") {
    const text: string = ev.message?.type === "text" ? ev.message.text : `[${ev.message?.type}]`;
    const leadId = await markInbound(c.id);
    await logTouch(c.id, "in", "message", text);
    // FR-01/02: source tag from the pre-filled CTA message
    if (ev.message?.type === "text") {
      const found = parseSource(text);
      const before = found.refCode ? await one("select referred_by from clients where id = $1", [c.id]) : null;
      const inviter = await applySource(c.id, leadId, found);
      // a new friend arrived with someone's invite link: free welcome reply + tell the inviter (lib/referral.ts)
      if (found.refCode && inviter && !before?.referred_by) {
        const R = await import("./referral");
        const [inv, me] = await Promise.all([one("select coalesce(name, display_name) n, line_user_id, followed from clients where id = $1", [inviter]),
          one("select coalesce(name, display_name) n from clients where id = $1", [c.id])]);
        if (inv?.line_user_id && inv.followed)
          await line.push(inv.line_user_id, [R.friendArrived(String(me?.n || "เพื่อนของคุณ").split(" ")[0], now)], `refjoin:${inviter}:${c.id}`).catch((e) => console.error("[ref] push", e));
        await logTouch(c.id, "out", "ref_welcome", String(inviter));
        const extra = await R.promoForFriend(c.id, now).catch(() => []);
        return { replyToken: ev.replyToken, messages: [R.friendWelcome(userId, inv?.n ? String(inv.n).split(" ")[0] : null), ...extra] as line.Msg[] };
      }
    }
    // Prestige gift card: "เปิดใช้บัตรของขวัญ VG-XXXX-XXXX" (the QR on the card fills this in) → credit to this person's Wallet
    if (ev.message?.type === "text" && /VG-[A-Z0-9]{4}-[A-Z0-9]{4}/i.test(text)) {
      const G = await import("./giftCards");
      const r = await G.redeem(text, c.id, now);
      await logTouch(c.id, "in", r.ok ? "gift_redeem" : "gift_redeem_fail", r.ok ? r.code : r.reason);
      if (r.ok) await notifyStaff(`🎁 เปิดใช้บัตรของขวัญ ${r.code} · ${r.amount.toLocaleString()} บาท`, `gift:${r.code}`).catch(() => {});
      return { replyToken: ev.replyToken, messages: [{ type: "text", text: G.redeemReply(r) }] };
    }
    // "ชวนเพื่อน": the person's own invite link and progress (free reply)
    if (ev.message?.type === "text" && /^(ชวนเพื่อน|แชร์ให้เพื่อน|ลิงก์ชวนเพื่อน|รหัสแนะนำ(ของฉัน)?)$/.test(text.trim())) {
      const R = await import("./referral");
      return { replyToken: ev.replyToken, messages: [await R.shareCard(c.id, userId, now)] };
    }
    // FR-09: any reply stops nurture and puts the person back in the inbox
    await q("update leads set status = 'Contacted', nurture_started_at = null where id = $1 and status = 'Nurture'", [leadId]);
    // Face Architecture Report: start / cancel by keyword (the ad's pre-filled message matches TRIGGER)
    if (ev.message?.type === "text" && FR.TRIGGER.test(text) && text.length < 80)
      return { replyToken: ev.replyToken, messages: await startFR(c.id, s, now, "keyword") };
    if (ev.message?.type === "text" && /^ยกเลิก(รายงาน)?$/.test(text.trim()) && (await FR.cancelFaceReport(c.id, now)))
      return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ยกเลิกคำขอรายงานแล้วค่ะ พิมพ์ “วิเคราะห์หน้า” เมื่อพร้อมได้เลยนะคะ" }] };
    // FR-33: photo for a pending "อยากให้หมอดู" request
    if (ev.message?.type === "image") {
      const cr = await one(`select id from care_requests where client_id = $1 and status in ('waiting_photo','waiting_review') and created_at > $2 order by id desc limit 1`,
        [c.id, new Date(now.getTime() - 48 * 3600_000).toISOString()]);
      if (cr) {
        const img = await line.content(ev.message.id).catch(() => null);
        if (img) await q("insert into photos(client_id, angle, mime, data) values ($1,'care',$2,$3)", [c.id, img.mime, img.data]);
        await q("update care_requests set status = 'waiting_review' where id = $1", [cr.id]);
        await alertCare(c.id, "ลูกค้าส่งรูปอาการหลังทำแล้ว รอพยาบาล/แพทย์ดู");
        return { replyToken: ev.replyToken, messages: [M.carePhotoThanks()] };
      }
      // Face Architecture Report waiting for its three photos
      const fr = await FR.activeReport(c.id, now);
      if (fr && fr.status === "waiting_photo") {
        const img = await line.content(ev.message.id).catch(() => null);
        const out = await FR.addFaceReportPhoto(c.id, img, now);
        if (out) return { replyToken: ev.replyToken, messages: out };
      }
      // otherwise it may be a transfer slip: kept for a cashier to confirm (never treated as a health photo)
      const img = await line.content(ev.message.id).catch(() => null);
      const kind = img ? await captureSlip(c.id, img, now).catch((e) => { console.error("[slip]", e); return null; }) : null;
      if (kind === "slip") {
        await logTouch(c.id, "in", "slip");
        await notifyStaff(`💳 มีสลิปโอนรอยืนยัน · ${process.env.APP_URL || ""}/staff/finance`, `slip:${c.id}:${Math.floor(now.getTime() / 600000)}`).catch(() => {});
        return { replyToken: ev.replyToken, messages: [{ type: "text", text: "ได้รับสลิปแล้วค่ะ ขอบคุณนะคะ ทีมจะตรวจสอบยอดและส่งใบเสร็จให้ค่ะ" }] };
      }
      if (kind === "duplicate") return { replyToken: ev.replyToken, messages: [{ type: "text", text: "สลิปนี้ได้รับแล้วค่ะ ไม่ต้องส่งซ้ำนะคะ 🙏" }] };
    }
    // running promotion: asked about it → the promo once, as a free reply (lib/promos.ts)
    if (ev.message?.type === "text") {
      const promo = await promoReply(c.id, text, now, userId).catch((e) => { console.error("[promo]", e); return null; });
      if (promo) return { replyToken: ev.replyToken, messages: promo as line.Msg[] };
    }
    const msgs: line.Msg[] = [];
    if (/จอง|นัด|คิว|book/i.test(text) && text.length < 40) msgs.push(M.bookingPrompt(userId));
    if (!isOpen(s, now) && !isAck(text)) {
      // FR-08: at most one off-hours reply per person per 12 hours, and only when a new conversation starts:
      // if the client already wrote in the last 3 hours, the team is (or was just) talking with them in OA Manager.
      const recent = await one(`select 1 from touchpoints where client_id = $1 and created_at > $2
          and (kind = 'off_hours' or (direction = 'in' and kind = 'message' and created_at < $3 and created_at > $4))`,
        [c.id, new Date(now.getTime() - 12 * 3600_000).toISOString(), new Date(now.getTime() - 1000).toISOString(), new Date(now.getTime() - 3 * 3600_000).toISOString()]);
      if (!recent) {
        await logTouch(c.id, "out", "off_hours");
        return { replyToken: ev.replyToken, messages: M.offHours(s, userId) };
      }
    }
    // Plain chat never asks for consent: it is collected where it is needed (booking form, Face Report, photos at the clinic),
    // so a client who ignores the buttons is never blocked or nagged.
    return msgs.length ? { replyToken: ev.replyToken, messages: msgs } : null; // humans answer in LINE OA Manager
  }
  return null;
}

/** "โอเคค่ะ", "ขอบคุณค่ะ", 👍, a sticker: closing words that never need an automatic answer. */
export function isAck(text: string) {
  const t = text.trim().toLowerCase().replace(/[\s!.~]+/g, "");
  if (t === "[sticker]" || !t) return true;
  return t.length <= 20 && /^(โอเค|okay|ok|โอเช|ได้|ค่ะ|คะ|ครับ|คับ|จ้า|จ้ะ|ขอบคุณ|ขอบใจ|thank|thx|รับทราบ|เข้าใจ|ok?ค่ะ|👍|🙏|❤|😊|🥰|ดีค่ะ|ดีครับ|ตกลง|โอเ)/.test(t);
}

async function startFR(clientId: number, s: ClinicSettings, now: Date, source: string) {
  const st = await consentState(clientId);
  const msgs = await FR.startFaceReport(clientId, st.data === true, source, now);
  return st.data === true ? msgs : [...msgs, M.consentAsk(s)];
}

export async function confirmStaffGroup() {
  const cand = await one<{ value: { groupId: string } }>("select value from settings where key = 'candidate_group'");
  if (!cand) return null;
  await saveSettings({ staffGroupId: cand.value.groupId });
  return cand.value.groupId;
}


/** FR-15: three nearest free slots from tomorrow on. */
export async function nextFreeSlots(s: ClinicSettings, now: Date, doctor: string, n = 3) {
  const out: { start: string }[] = [];
  for (let i = 0; i <= s.horizonDays && out.length < n; i++) {
    const d = addDays(todayBkk(now), i);
    for (const x of await availableSlots(d, s, doctor, now)) { if (x.available) out.push(x); if (out.length >= n) break; }
  }
  return out;
}

/** Money figures go to the management group only; the staff group just gets a short receipt. */
async function formFromGroup(ev: Ev, groupId: string, s: ClinicSettings) {
  try {
    const img = await line.content(ev.message.id);
    const { ingestFormImage } = await import("./salesForm");
    const text = await ingestFormImage(ev.message.id, groupId, img.data, img.mime);
    if (!text) return; // not a sales form (e.g. a normal photo)
    // Posted in the management group: answer with the reply token (free, no push quota).
    if (groupId === s.execGroupId && ev.replyToken) { await line.reply(ev.replyToken, [{ type: "text", text }]); return; }
    // Posted in the staff group: money figures go to the management group only (push = quota); the staff group gets a receipt.
    let pushed = false;
    if (s.execGroupId) pushed = await line.push(s.execGroupId, [{ type: "text", text }], `form:${ev.message.id}`).then(() => true, (e) => { console.error("[form] push exec", e); return false; });
    if (ev.replyToken) await line.reply(ev.replyToken, [{ type: "text", text: pushed
      ? "รับฟอร์มยอดขายแล้วค่ะ ระบบตรวจทานและรวมในรายงานผู้บริหารให้แล้ว 🙏"
      : `รับฟอร์มยอดขายแล้วค่ะ บันทึกในระบบแล้ว (ส่งสรุปเข้ากลุ่มผู้บริหารไม่ได้เพราะโควตา LINE เดือนนี้หมด) ดูสรุปได้ที่ ${process.env.APP_URL || ""}/staff/finance` }]);
  } catch (e) {
    console.error("[form] read failed", e);
    if ((e as Error)?.name === "AiUnavailable") {
      // the AI is switched off (no key / no card on the gateway): say so once a day instead of "cannot read" every time
      const { once } = await import("./jobs");
      if (groupId === s.execGroupId && (await once(`ai-off:${new Date().toISOString().slice(0, 10)}`)) && ev.replyToken)
        await line.reply(ev.replyToken, [{ type: "text", text: `ระบบอ่านรูปอัตโนมัติยังไม่ได้เปิดใช้ (ต้องใส่ ANTHROPIC_API_KEY ในโปรเจกต์ vinfinity-line บน Vercel) ระหว่างนี้กรอกยอดได้ที่ ${process.env.APP_URL || ""}/staff/finance` }]).catch(() => {});
      return;
    }
    const apiDown = /anthropic \d{3}|ai gateway|fetch failed|timeout/i.test(String((e as Error)?.message));
    if (groupId === s.execGroupId && ev.replyToken) await line.reply(ev.replyToken, [{ type: "text", text: apiDown
      ? `ระบบอ่านรูปขัดข้องชั่วคราว (ไม่ใช่ที่รูป) ทีมระบบกำลังดูอยู่ค่ะ ระหว่างนี้กรอกยอดได้ที่ ${process.env.APP_URL || ""}/staff/finance`
      : `อ่านฟอร์มจากรูปนี้ไม่ได้ค่ะ ลองส่งภาพที่ชัดขึ้น หรือกรอกที่ ${process.env.APP_URL || ""}/staff/finance` }]).catch(() => {});
  }
}
