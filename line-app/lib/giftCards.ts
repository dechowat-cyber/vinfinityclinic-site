import crypto from "crypto";
import { q, one } from "./db";
import { creditGift } from "./wallet";

/** Prestige Gift Wallet: denominations offered to companies. Prices and bonuses are set by the clinic. */
export const GIFT_TIERS = [
  { key: "prestige5", name: "Prestige 5", count: 5, pay: 50_000, each: 11_000, perk: "ป้ายชื่อผู้มอบบนบัตร" },
  { key: "prestige10", name: "Prestige 10", count: 10, pay: 100_000, each: 11_500, perk: "ดริปผิว GLOW ให้ผู้ซื้อ 1 ครั้ง" },
  { key: "prestige20", name: "Prestige 20", count: 20, pay: 200_000, each: 12_000, perk: "Wallet ส่วนตัวผู้ซื้อ 10,000" },
  { key: "black", name: "Black Card", count: 1, pay: 30_000, each: 36_000, perk: "หมอบาสประเมินและวางแผนเอง" },
] as const;
export const GIFT_VALID_MONTHS = 12;

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
export const CODE_RE = /\bVG-([A-HJ-NP-Z2-9]{4})-([A-HJ-NP-Z2-9]{4})\b/i;
function newCode() {
  const b = crypto.randomBytes(8);
  const c = Array.from(b, (x) => ALPHA[x % ALPHA.length]).join("");
  return `VG-${c.slice(0, 4)}-${c.slice(4)}`;
}
/** What the QR on a card opens: the OA chat with the activation text filled in. */
export const redeemUrl = (code: string) =>
  `https://line.me/R/oaMessage/${encodeURIComponent(process.env.LINE_OA_ID || "@vinfinityclinic")}/?${encodeURIComponent(`เปิดใช้บัตรของขวัญ ${code}`)}`;

export async function createBatch(o: { buyer: string; tier?: string | null; count: number; amount: number; paid?: number | null; note?: string | null; staffId: number | null; now?: Date }) {
  const count = Math.floor(Number(o.count)), amount = Math.round(Number(o.amount));
  if (!o.buyer.trim() || !(count >= 1 && count <= 200) || !(amount >= 1000 && amount <= 500_000)) throw new Error("bad_batch");
  const now = o.now ?? new Date();
  const b = await one("insert into gift_batches(buyer, tier, count, amount, paid, note, created_by, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id",
    [o.buyer.trim().slice(0, 120), o.tier ?? null, count, amount, o.paid ?? null, o.note?.slice(0, 500) ?? null, o.staffId, now.toISOString()]);
  const id = Number(b!.id);
  const exp = new Date(now); exp.setMonth(exp.getMonth() + GIFT_VALID_MONTHS);
  for (let i = 0; i < count; i++) {
    for (let t = 0; t < 5; t++) {
      const r = await one("insert into gift_cards(code, batch_id, amount, expires_at) values ($1,$2,$3,$4) on conflict do nothing returning code", [newCode(), id, amount, exp.toISOString()]);
      if (r) break;
    }
  }
  return id;
}

export type RedeemResult = { ok: true; amount: number; code: string } | { ok: false; reason: "not_found" | "used" | "used_by_you" | "expired" | "void" };

/** One code, one Wallet, once: the claim is a single guarded update, so two people (or two taps) can never both get it. */
export async function redeem(raw: string, clientId: number, now = new Date()): Promise<RedeemResult> {
  const m = CODE_RE.exec(raw);
  if (!m) return { ok: false, reason: "not_found" };
  const code = `VG-${m[1].toUpperCase()}-${m[2].toUpperCase()}`;
  const r = await one(`update gift_cards g set redeemed_by = $2, redeemed_at = $3
      where code = $1 and redeemed_at is null and voided_at is null and expires_at > $3
      returning amount::float amount, (select buyer from gift_batches where id = g.batch_id) buyer`, [code, clientId, now.toISOString()]);
  if (r) {
    await creditGift(clientId, Number(r.amount), `บัตรของขวัญ ${code} · จาก ${r.buyer}`, now);
    return { ok: true, amount: Number(r.amount), code };
  }
  const g = await one("select redeemed_by, redeemed_at, voided_at, expires_at from gift_cards where code = $1", [code]);
  if (!g) return { ok: false, reason: "not_found" };
  if (g.voided_at) return { ok: false, reason: "void" };
  if (g.redeemed_at) return { ok: false, reason: Number(g.redeemed_by) === clientId ? "used_by_you" : "used" };
  return { ok: false, reason: "expired" };
}

export function redeemReply(r: RedeemResult): string {
  if (r.ok) return `🎁 เปิดใช้บัตรของขวัญเรียบร้อยค่ะ\nเครดิต ${r.amount.toLocaleString("th-TH")} บาท เข้า Vinfinity Wallet ของคุณแล้ว ใช้ได้กับทุกโปรแกรมในคลินิก\n\nสิทธิ์นี้รวมการปรึกษาและประเมินหน้ากับแพทย์ ทักแชตนี้เพื่อนัดเวลาที่สะดวกได้เลยค่ะ\n(ผู้มอบบัตรจะไม่เห็นรายละเอียดการรักษาของคุณ)`;
  return {
    not_found: "ไม่พบรหัสบัตรนี้ค่ะ รบกวนตรวจรหัสบนบัตรอีกครั้ง หรือส่งรูปบัตรให้แอดมินช่วยตรวจได้เลยค่ะ",
    used: "บัตรใบนี้ถูกเปิดใช้ไปแล้วค่ะ ถ้าคิดว่าไม่ถูกต้อง ส่งรูปบัตรให้แอดมินช่วยตรวจสอบได้เลยค่ะ",
    used_by_you: "บัตรใบนี้เปิดใช้กับบัญชีของคุณเรียบร้อยแล้วค่ะ เครดิตอยู่ใน Vinfinity Wallet แล้วนะคะ",
    expired: "บัตรใบนี้หมดอายุแล้วค่ะ ติดต่อแอดมินได้เลยนะคะ",
    void: "บัตรใบนี้ถูกยกเลิกแล้วค่ะ ติดต่อแอดมินได้เลยนะคะ",
  }[r.reason];
}

/** Buyer-facing summary: how many cards were activated, never who or what they had done. */
export async function batches() {
  return q(`select b.id, b.buyer, b.tier, b.count, b.amount::float amount, b.paid::float paid, b.note, b.created_at,
      count(g.redeemed_at)::int redeemed, min(g.expires_at) expires_at
    from gift_batches b left join gift_cards g on g.batch_id = b.id group by b.id order by b.id desc limit 100`);
}
export type GiftCardRow = { code: string; amount: number; expires_at: string; redeemed_at: string | null; voided_at: string | null };
export const cardsOf = (batchId: number) =>
  q<GiftCardRow>("select code, amount::float amount, expires_at, redeemed_at, voided_at from gift_cards where batch_id = $1 order by created_at, code", [batchId]);
