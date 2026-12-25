import { q, one } from "./db";
import { logTouch } from "./crm";
import { image, broadcastText } from "./messages";
import { absImages, SCULPTRA_MAINT_MSG, STYLAGE_LIPS_MSG, MAKEOVER_MSG, WALLET_BOOST_MSG, RE2O_MSG, SD_XMAS_MSG, WISH_MSG } from "./campaignMedia";
import { bookUrl } from "./link";
import { thaiDate, thaiTime } from "./time";
import { notifyStaff } from "./notify";
import type { Msg } from "./line";
import { refEventKb } from "./referral";
import { GIFTS, GIFT_ASK, GIFT_PAGE, GIFT_RANGE, GIFT_USE_BY, GIFT_START, GIFT_YEAR_END, giftNamed, todayGift } from "./gifts";

// Time-boxed promotions that work without the LINE message quota (every message here is a reply, which is free):
//  1) a customer who asks about the product, taps "โปรเดือนนี้" in the rich menu, or adds the OA gets the promo;
//  2) limited promos have a "กดรับสิทธิ์" button: a live counter of seats, held 48 h until the person books;
//  3) the team sends it one by one in LINE OA Manager chat (also free) from /staff/leads#promo.
// A promo runs only between `from` and `until`, so an expired price is never sent or quoted.

export type PromoCard = { hero: string; title: string; price: string; was?: string; lines: string[]; claimText: string; detailUrl?: string };
export type Promo = {
  key: string; label: string; from?: string; until: string;
  trigger: RegExp; image: string; preview: string;
  text: string; ask: string;
  /** limited seats: how many, how long a seat is held before the person books */
  limit?: number; holdHours?: number; maxPer?: string;
  card?: PromoCard;
  /** one line for น้องวิน / the lead agent while the promo runs */
  kb: string;
  /** who is worth a personal message: treatment categories and words in what they asked */
  categories: string[]; interest: string;
  /** only for a target group (sent by campaign): never shown for "โปร", a bare "สนใจ", or to new friends */
  private?: boolean;
  /** pay-in-full offer: a claim locks the offer and asks for payment by this time instead of a booking seat */
  payBy?: string;
};

const NAVY = "#1E3470", MUTED = "#5A6480";

/** Never answer a complaint or an after-care problem with an offer. */
const NOT_SALES = /บวม|ช้ำ|ปวด|เจ็บ|แดง|ร้อน|คัน|ผิดปกติ|แพ้|สลาย|ไม่พอใจ|ร้องเรียน|คืนเงิน|เป็นก้อน|ไข้/;
/** Asking about promotions in general → the running one(s). */
const GENERIC = /^(โปร(เดือนนี้|โมชั่น)?|มีโปร.*|โปรอะไร.*|โปรโมชั่น.*)$/;
/** "สนใจ" alone while a promo runs almost always means the promo. */
const BARE = /^(สนใจ|ขอรายละเอียด|ขอข้อมูล|ขอราคา|interested)/i;
/** Wants the seat: the card's button posts "ขอรับสิทธิ์ …". */
const CLAIM = /รับสิทธิ์/;

const SITE = "https://vinfinity-line.vercel.app";
/** One promo per December day from the gift calendar; only that day's box is live, so a bare "รับสิทธิ์" means today's gift. */
const GIFT_PROMOS: Promo[] = GIFTS.map((g) => ({
  key: g.key,
  label: `ของขวัญวันที่ ${g.label} · ${g.title} · ${g.limit} สิทธิ์`,
  from: g.from, until: g.until,
  trigger: GIFT_ASK,
  image: g.image, preview: g.preview,
  limit: g.limit, holdHours: 48, maxPer: `คนละ 1 สิทธิ์ · ใช้ได้ถึง ${GIFT_USE_BY}`,
  card: {
    hero: g.image,
    title: `🎁 ของขวัญวันที่ ${g.label} · ${g.title}`,
    price: g.price, ...(g.was ? { was: `ปกติ ${g.was}` } : {}),
    lines: [g.cond, `เพียง ${g.limit} สิทธิ์ · กดรับได้วันนี้วันเดียว · คนละ 1 สิทธิ์ · ใช้ได้ถึง ${GIFT_USE_BY}`, "แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้"],
    claimText: g.claimText,
    detailUrl: `${SITE}${GIFT_PAGE}?s=line`,
  },
  text: `🎁 ปฏิทินของขวัญ สวยก่อนปีใหม่ · กล่องวันที่ ${g.label}
${g.title} ${g.price}${g.was ? ` (ปกติ ${g.was})` : ""}
${g.cond}

เพียง ${g.limit} สิทธิ์ กดรับได้วันนี้วันเดียว · ใช้ได้ถึง ${GIFT_USE_BY}
แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้`,
  ask: g.claimText,
  kb: `Year-end gift calendar 'ปฏิทินของขวัญ สวยก่อนปีใหม่' (one box per day, 25 Nov – 31 Dec 2026, same offer for everyone that day, not a lucky draw). Today's box (${g.label}): ${g.kb}. Only ${g.limit} places today, 1 per person, claim today in LINE by tapping 'กดรับสิทธิ์' (or typing '${g.claimText}'), choose an appointment within 48 hours, use by 31 January 2027. Not combined with other promotions. Calendar page: ${SITE}${GIFT_PAGE}. Do not reveal future days' gifts. Results vary.`,
  categories: g.categories,
  interest: "ปฏิทิน|ของขวัญ|ปีใหม่|ฟิลเลอร์|filler|ยกกระชับ|ผิว|ดริป|คอลลาเจน|em lift|สกินบูสเตอร์",
}));

/** Replies about the calendar that are not today's box: a claim for another day, or a question before 1 Dec / after 31 Dec. */
export function giftNotice(text: string, now = new Date()): Msg[] | null {
  const today = todayGift(now);
  const link = `${SITE}${GIFT_PAGE}?s=line`;
  const named = giftNamed(text);
  if (named && named !== today) {
    const head = now.getTime() < Date.parse(named.from) ? `กล่องวันที่ ${named.label} ยังไม่เปิดค่ะ 🎁` : `กล่องวันที่ ${named.label} หมดเวลากดรับแล้วค่ะ 🙏`;
    return [{ type: "text", text: today ? `${head}\nตอนนี้เปิดกล่องวันที่ ${today.label} แล้ว: ${today.title} ${today.price}\nพิมพ์ “รับสิทธิ์” เพื่อรับของขวัญวันนี้ หรือดูปฏิทินที่ ${link}` : `${head}\nเปิดดูปฏิทินของขวัญได้ที่ ${link}` }];
  }
  if (today || !/ปฏิทิน|เปิดกล่อง|สวยก่อนปีใหม่|ของขวัญ\s*ปีใหม่/.test(text)) return null;
  if (now.getTime() < Date.parse(GIFT_START) && now.getTime() > Date.parse("2026-11-20T00:00:00+07:00"))
    return [{ type: "text", text: `🎁 ปฏิทินของขวัญ สวยก่อนปีใหม่ (${GIFT_RANGE}) กำลังจะเปิดค่ะ\nเปิดได้วันละ 1 กล่อง ทุกคนได้ของขวัญเดียวกันในวันนั้น สิทธิ์มีจำนวนจำกัดต่อวัน\nกดดูปฏิทินและชวนเพื่อนได้ที่ ${link}` }];
  if (now.getTime() > Date.parse(GIFT_YEAR_END) && now.getTime() < Date.parse("2027-01-31T23:59:59+07:00"))
    return [{ type: "text", text: `ปฏิทินของขวัญปิดแล้วค่ะ ขอบคุณที่ร่วมสนุกนะคะ 💙 ใครรับสิทธิ์ไว้แล้ว ใช้ได้ถึง ${GIFT_USE_BY} ค่ะ` }];
  return null;
}

export const PROMOS: Promo[] = [...GIFT_PROMOS, {
  // December filler check (doctor's decision 2026-11-24), replaced the same afternoon by the December gift calendar (lib/gifts.ts)
  key: "fillercheck-2612",
  label: "เช็กฟิลเลอร์ก่อนปีใหม่ 8,990/cc · 20 สิทธิ์ (24 พ.ย.–31 ธ.ค. 69)",
  from: "2026-11-24T00:00:00+07:00",
  until: "2026-11-24T17:00:00+07:00",
  trigger: /เช็[กค]\s*ฟิลเลอร์|ฟิลเลอร์\s*ก่อนปีใหม่|ฟิลเลอร์ปีใหม่|8,?990|ฟิลเลอร์|filler/i,
  image: "/campaign/fillercheck-2612/1-1x1.jpg",
  preview: "/campaign/fillercheck-2612/1-1x1-p.jpg",
  limit: 20, holdHours: 48, maxPer: "คนละ 1 สิทธิ์ · จำนวน cc ตามที่แพทย์ประเมิน",
  card: {
    hero: "/campaign/fillercheck-2612/1-1x1.jpg",
    title: "เช็กฟิลเลอร์ก่อนปีใหม่",
    price: "8,990 บาท / cc",
    was: "ปกติ 9,990 บาท / cc",
    lines: ["โปรแกรมฉีดฟิลเลอร์ HA · คุณหมอประเมินฟิลเลอร์เดิมก่อนเติมทุกครั้ง", "เพียง 20 สิทธิ์ · คนละ 1 สิทธิ์ · ถึง 31 ธ.ค. · เลือกวันนัดภายใน 48 ชม.", "จำนวน cc และตำแหน่งตามการประเมินของแพทย์ · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้"],
    claimText: "ขอรับสิทธิ์เช็กฟิลเลอร์ 8,990 ค่ะ",
  },
  text: `✨ เช็กฟิลเลอร์ก่อนปีใหม่ · โปรแกรมฉีดฟิลเลอร์ HA

ฟิลเลอร์เดิมอาจยังอยู่มากกว่าที่คิด
คุณหมอประเมินก่อนเติมทุกครั้ง บางคนคำตอบคือยังไม่ต้องเติม
1) เล่าประวัติ เคยฉีดที่ไหน กี่ cc เมื่อไหร่
2) ถ่ายภาพมาตรฐาน ประเมินทีละจุด
3) เติมเท่าที่จำเป็นตามแผนของคุณหมอ

💙 8,990.- / cc (ปกติ 9,990.-) เพียง 20 สิทธิ์ ถึง 31 ธ.ค. นี้
คนละ 1 สิทธิ์ · จำนวน cc และตำแหน่งตามการประเมินของแพทย์ · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กดปุ่ม “กดรับสิทธิ์” ในการ์ดด้านล่าง หรือพิมพ์ “รับสิทธิ์เช็กฟิลเลอร์” ได้เลยค่ะ`,
  ask: "ขอรับสิทธิ์เช็กฟิลเลอร์ 8,990 ค่ะ",
  kb: "December filler check 'เช็กฟิลเลอร์ก่อนปีใหม่' (24 November – 31 December 2026): HA filler programme 8,990 THB per cc (regular 9,990 THB per cc). The doctor first reviews the patient's previous filler (where, how many cc, when) with standard photos and only adds what is needed; for some patients the answer is no filler needed yet. Number of cc and areas are decided by the doctor. Only 20 places, 1 per person, not combined with other promotions. Claim in the clinic's LINE by typing 'เช็กฟิลเลอร์' and tapping 'กดรับสิทธิ์', then choose an appointment within 48 hours. Results vary; do not promise specific results or duration.",
  categories: ["ฟิลเลอร์"],
  interest: "ฟิลเลอร์|filler|ร่องแก้ม|ใต้ตา|คาง|จมูก|ขมับ|ปาก|กรอบหน้า|แก้มตอบ|harmony|haca|sculptra",
}, {
  // 11.11 one-day offer (doctor's decision 2026-11-11): first in the list so a bare "รับสิทธิ์" today means this one
  key: "1111-2611",
  label: "11.11 สวยครบ 2 จุด 11,111 · 11 สิทธิ์",
  from: "2026-11-11T00:00:00+07:00",
  until: "2026-11-11T23:59:59+07:00",
  trigger: /11[.\/]11|11,?111|2\s*จุด|สองจุด|doublo|ดับโบล|ดูโบล|ดับเบิ้ลโล|hifu|ไฮฟู|vitaran|ไวทาแรน|วิทาแรน/i,
  image: "/campaign/1111-2611/1-1x1.jpg",
  preview: "/campaign/1111-2611/1-1x1-p.jpg",
  limit: 11, holdHours: 48, maxPer: "คนละ 1 สิทธิ์",
  card: {
    hero: "/campaign/1111-2611/1-1x1.jpg",
    title: "11.11 สวยครบ 2 จุด",
    price: "11,111 บาท",
    lines: ["คุณหมอเลือกให้ 2 จาก 3: ฟิลเลอร์ HA 1 cc · New Doublo 2.0 หัว Pen ไม่จำกัดช็อต · Vitaran 1 cc", "เพียง 11 สิทธิ์ · กดรับสิทธิ์ภายในวันนี้ (11 พ.ย.) · คนละ 1 สิทธิ์ · เลือกวันนัดภายใน 48 ชม. · เข้ารับบริการได้ถึง 30 พ.ย.", "แพทย์เป็นผู้เลือก 2 จุดและจำนวนช็อตตามการประเมิน · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้"],
    claimText: "ขอรับสิทธิ์ 11.11 ค่ะ",
  },
  text: `🎉 11.11 สวยครบ 2 จุด วันนี้วันเดียว

คุณหมอประเมินรายเคส แล้วเลือกให้ 2 จาก 3
• ฟิลเลอร์ HA 1 cc
• New Doublo 2.0 หัว Pen ไม่จำกัดช็อต
• Vitaran 1 cc
💙 11,111.- เพียง 11 สิทธิ์

กดรับสิทธิ์ภายในวันนี้ แล้วเลือกวันนัดภายใน 48 ชม. เข้ารับบริการได้ถึง 30 พ.ย.
แพทย์เป็นผู้เลือก 2 จุดและจำนวนช็อตตามการประเมิน · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้
👉 กดปุ่ม “กดรับสิทธิ์” ในการ์ดด้านล่าง หรือพิมพ์ “รับสิทธิ์ 11.11” ได้เลยค่ะ`,
  ask: "ขอรับสิทธิ์ 11.11 ค่ะ",
  kb: "11.11 one-day offer 'สวยครบ 2 จุด' (claim on 11 November 2026 only): 11,111 THB for 2 of these 3, chosen by the doctor after assessing the face: HA filler 1 cc, New Doublo 2.0 Pen handpiece with no shot limit (the doctor sets the number of shots), Vitaran 1 cc. Only 11 places, 1 per person, not combined with other promotions. Claim in the clinic's LINE by typing '11.11' and tapping 'กดรับสิทธิ์', choose an appointment within 48 hours, visit by 30 November 2026. Results vary.",
  categories: ["ยกกระชับ", "สกินบูสเตอร์", "ผิว", "ฟิลเลอร์"],
  interest: "doublo|hifu|ไฮฟู|ยกกระชับ|กระชับ|หย่อน|vitaran|ไวทาแรน|สกินบูสเตอร์|booster|รูขุมขน|ผิว|ฟิลเลอร์|filler|ร่องแก้ม|ใต้ตา|คาง",
}, {
  // EM Lift launch (doctor's brief 2026-11-15): early bird 4,500 per area, regular 5,990 after; end date 30 Nov is an assumption to confirm
  key: "emlift-2611",
  label: "EM Lift Early Bird 4,500/จุด/ครั้ง · คอร์ส 4 ครั้ง 18,000 (ถึง 30 พ.ย. 69)",
  from: "2026-11-15T00:00:00+07:00",
  until: "2026-11-30T23:59:59+07:00",
  trigger: /em\s*-?\s*lift|อีเอ็ม\s*ลิ[ฟฟ]ท์?|early\s*bird|เออร์ลี่|electromagnetic|แม่เหล็ก/i,
  image: "/campaign/emlift-2611/1-1x1.jpg",
  preview: "/campaign/emlift-2611/1-1x1-p.jpg",
  text: `✨ โปรแกรมใหม่ที่ Vinfinity · โปรแกรม EM Lift
โปรแกรมคลื่นแม่เหล็กไฟฟ้า ไม่ใช้เข็ม ทำได้ทั้งผู้หญิงและผู้ชาย

💙 Early Bird 4,500.- ต่อจุด ต่อครั้ง (ปกติ 5,990.-) ถึง 30 พ.ย. นี้
เลือกจุดได้: หน้าผาก · ใต้ตา · แก้ม · ใต้คาง · คอ · บ่า
(ใต้ตาและแก้มนับข้างละ 1 จุด)
คอร์ส 4 ครั้งตามโปรแกรม (สัปดาห์ละครั้ง) 18,000.- ต่อจุด · ปกติ 23,960.-

แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล
กดปุ่มด้านล่าง หรือพิมพ์วัน-เวลาที่สะดวกได้เลยค่ะ`,
  ask: "สนใจ EM Lift Early Bird ขอจองคิวค่ะ",
  kb: "EM Lift (new, non-needle electromagnetic treatment; pads are placed on the chosen areas; for women and men). Early Bird until 30 November 2026: 4,500 THB per area per session (regular 5,990 THB per area per session afterwards); the full 4-session programme is 18,000 THB per area at the Early Bird price (regular 23,960 THB). Areas: forehead, under-eye (each side counts as 1 area), cheek (each side counts as 1 area), under the chin, neck, shoulders. Recommended programme: 4 sessions, one week apart. For several areas, multiply per area; hand over to staff to confirm the total. Do not state specific results, duration of effect or downtime; the doctor assesses first; results vary.",
  categories: ["ยกกระชับ"],
  interest: "em lift|emlift|ยกกระชับ|กระชับ|หย่อน|ไม่ใช้เข็ม|กลัวเข็ม|hifu|ไฮฟู|doublo|กรอบหน้า|เหนียง|ใต้คาง",
}, {
  key: "haca-2610",
  label: "HArmonyCa Early Bird (จองภายใน 31 ต.ค. 69)",
  until: "2026-10-31T23:59:59+07:00",
  trigger: /harmony\s*ca|\bha\s*\+\s*ca|\bhaca\b|ฮาร์โมนี|ฮาโมนี|เฮอโมนิ|ฮาร์โมนิ|ฮาก้า|ยกกระชับ|ฟิลเลอร์|filler/i,
  image: "/campaign/haca-2610/1-1x1.jpg",
  preview: "/campaign/haca-2610/1-1x1-p.jpg",
  text: `✨ HArmonyCa (HA + CaHA) ฟิลเลอร์ไฮบริด
เติมเต็ม + กระชับ ในเข็มเดียว

💙 Early Bird จองภายใน 31 ต.ค. นี้
2 cc เหลือ 36,900.- (ปกติ 59,800.-)
1 cc 29,900.-
หลัง 31 ต.ค. 2 cc ราคา 39,990.-

แพทย์ประเมินโครงหน้าก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล
กดปุ่มด้านล่าง หรือพิมพ์วัน-เวลาที่สะดวกได้เลยค่ะ`,
  ask: "สนใจโปร HArmonyCa Early Bird ขอจองคิวค่ะ",
  kb: "HArmonyCa (HA + CaHA) Early Bird: book by 31 October 2026 → 2 cc 36,900 THB (regular 59,800 THB). 1 cc 29,900 THB. From 1 November 2026, 2 cc is 39,990 THB. The doctor assesses the face first; results vary.",
  categories: ["ฟิลเลอร์", "ยกกระชับ", "กระตุ้นคอลลาเจน"],
  interest: "ฟิลเลอร์|filler|harmony|haca|ฮาร์โมนี|เฮอโมนิ|ยกกระชับ|กระชับ|หย่อน|ร่องแก้ม|แก้มตอบ|ขมับ|คาง|กรอบหน้า|sculptra|สกัลป์|hifu|ไฮฟู|lift",
}, {
  key: "sculptra-2611",
  label: "Sculptra 15,990 · 10 สิทธิ์ (1–15 พ.ย. 69)",
  from: "2026-11-01T00:00:00+07:00",
  until: "2026-11-15T23:59:59+07:00",
  trigger: /sculptra|สกัลป์|สคัลป์|สกัลพ์|กระตุ้นคอลลาเจน|คอลลาเจน|plla|ผิวหย่อน|หน้าหย่อน|ยกกระชับ|ฟิลเลอร์|filler/i,
  image: "/campaign/sculptra-2611/1-1x1.jpg",
  preview: "/campaign/sculptra-2611/1-1x1-p.jpg",
  limit: 10, holdHours: 48, maxPer: "คนละไม่เกิน 2 ขวด",
  card: {
    hero: "/campaign/sculptra-2611/1-1x1.jpg",
    title: "Sculptra กระตุ้นคอลลาเจน",
    price: "15,990 บาท / ขวด",
    was: "ปกติ 24,995 บาท",
    lines: ["เพียง 10 สิทธิ์ · คนละไม่เกิน 2 ขวด · 1–15 พ.ย.", "กดรับสิทธิ์ แล้วเลือกวันนัดภายใน 48 ชม.", "แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้"],
    claimText: "ขอรับสิทธิ์ Sculptra 15,990 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/sculptra/?utm_source=line&utm_medium=promo",
  },
  text: `✨ SCULPTRA กระตุ้นคอลลาเจนของผิวเอง ผิวแน่นขึ้นแบบค่อยเป็นค่อยไป

💙 15,990.- / ขวด (ปกติ 24,995.-)
เพียง 10 สิทธิ์ · คนละไม่เกิน 2 ขวด · 1–15 พ.ย. หรือจนกว่าสิทธิ์จะหมด
กดรับสิทธิ์ แล้วเลือกวันนัดภายใน 48 ชม.

แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปร/แพ็กเกจอื่นไม่ได้
👉 ตอบกลับคำว่า “รับสิทธิ์” ระบบจะแจ้งทันทีว่าได้สิทธิ์ที่เท่าไรค่ะ`,
  ask: "ขอรับสิทธิ์ Sculptra 15,990 ค่ะ",
  kb: "Sculptra promotion 1–15 November 2026: 15,990 THB per vial (regular 24,995 THB), only 10 places, at most 2 vials per person, not combined with other promotions or packages. To get a place, tap 'กดรับสิทธิ์' in the clinic's LINE (@vinfinityclinic) and book within 48 hours. The doctor assesses first; results build gradually and vary.",
  categories: ["กระตุ้นคอลลาเจน", "ยกกระชับ", "ฟิลเลอร์"],
  interest: "sculptra|สกัลป์|สคัลป์|คอลลาเจน|plla|หย่อน|ริ้วรอย|ผิวบาง|กระชับ|ยกกระชับ|ร่องแก้ม|แก้มตอบ|ขมับ|ฟิลเลอร์|filler|hifu|ไฮฟู|lift",
}, {
  key: "sculptra-maint-2611",
  label: "Sculptra Maintenance 15,990 · ลูกค้าเก่า Sculptra · ชำระเต็มภายใน 30 พ.ย.",
  from: "2026-11-30T00:00:00+07:00",
  until: "2026-11-30T23:59:59+07:00",
  private: true,
  payBy: "2026-11-30T23:59:59+07:00",
  trigger: /maint|เมนเท|เมนเทแนนซ์|รับสิทธิ์\s*sculptra/i,
  image: "/campaign/sculptra-maint-2611/1-1x1.jpg",
  preview: "/campaign/sculptra-maint-2611/1-1x1-p.jpg",
  card: {
    hero: "/campaign/sculptra-maint-2611/1-1x1.jpg",
    title: "Sculptra Maintenance",
    price: "15,990 บาท / ขวด",
    lines: ["แถม Glow Recovery Treatment 1 ครั้ง + Red Light 1 ครั้ง", "ชำระเต็มจำนวนภายในวันนี้ (30 พ.ย.) เท่านั้น", "เฉพาะลูกค้าที่เคยทำ Sculptra กับหมอบาส · แพทย์ประเมินก่อนฉีดทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้"],
    claimText: "ขอรับสิทธิ์ Sculptra Maintenance 15,990 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/sculptra/?utm_source=line&utm_medium=promo",
  },
  text: SCULPTRA_MAINT_MSG,
  ask: "ขอรับสิทธิ์ Sculptra Maintenance 15,990 ค่ะ",
  kb: "Sculptra Maintenance, 30 November 2026 only, ONLY for clients who previously had Sculptra with Dr. Bas: 15,990 THB per vial, plus 1 free 'Glow Recovery Treatment' (facial treatment) and 1 free Red Light session. Must be paid in full by 23:59 on 30 November 2026. Do not offer it to anyone else. The doctor assesses before injecting; results vary.",
  categories: ["กระตุ้นคอลลาเจน"],
  interest: "sculptra|สกัลป์|สคัลป์|plla",
}, {
  key: "stylage-lips-2612",
  label: "Stylage Special Lips 9,990 · เปิดตัว · 10 สิทธิ์ (ถึง 15 ธ.ค. 69)",
  from: "2026-11-30T00:00:00+07:00",
  until: "2026-12-15T23:59:59+07:00",
  trigger: /stylage|สไตลาจ|สไตเลจ|special\s*lips|ฟิลเลอร์ปาก|ปากอิ่ม|ปากบาง|เติมปาก|lip\s*filler|filler\s*lip/i,
  image: "/campaign/stylage-lips-2612/1-1x1.jpg",
  preview: "/campaign/stylage-lips-2612/1-1x1-p.jpg",
  limit: 10, holdHours: 48,
  card: {
    hero: "/campaign/stylage-lips-2612/1-1x1.jpg",
    title: "STYLAGE Special Lips",
    price: "9,990 บาท / 1 cc",
    was: "ปกติ 18,990 บาท",
    lines: ["เปิดตัวในไทย · 1 ใน 3 คลินิกแรก · 10 สิทธิ์ ถึง 15 ธ.ค.", "โควตาหมอบาสคัดเคสเพื่อนำเสนอในเวทีวิชาการนานาชาติ · ยินยอมให้บันทึกภาพก่อน–หลัง", "กดรับสิทธิ์ แล้วเลือกวันนัดภายใน 48 ชม. · แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล"],
    claimText: "ขอรับสิทธิ์ Stylage Special Lips 9,990 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/filler/lips/?utm_source=line&utm_medium=promo",
  },
  text: STYLAGE_LIPS_MSG,
  ask: "ขอรับสิทธิ์ Stylage Special Lips 9,990 ค่ะ",
  kb: "Launch of STYLAGE Special Lips (Vivacy, France) lip filler, 30 Nov–15 Dec 2026: 9,990 THB per 1 cc (regular 18,990 THB), only 10 places, a special quota because Dr. Bas is selecting cases to present at international academic meetings, so the client agrees to before/after photos for academic use. Vinfinity is one of the first 3 clinics in Thailand to offer it. Claim with 'กดรับสิทธิ์' in LINE and book within 48 hours. The doctor assesses first; results vary; not combined with other promotions.",
  categories: ["ฟิลเลอร์"],
  interest: "ปาก|lip|stylage|สไตลาจ|ฟิลเลอร์|filler",
}, {
  key: "makeover-2612",
  label: "New Year Makeover 79,000 · ร้อยไหม+ฟิลเลอร์ 4cc · 10 สิทธิ์ (จองถึง 31 ธ.ค. ใช้ถึง 28 ก.พ.)",
  from: "2026-12-12T00:00:00+07:00",
  until: "2026-12-31T23:59:59+07:00",
  trigger: /make\s*over|เมค\s*โอเวอร์|เมคโอเวอร์|79,?000|79k/i,
  image: "/campaign/makeover-2612/1-1x1.jpg",
  preview: "/campaign/makeover-2612/1-1x1-p.jpg",
  limit: 10, holdHours: 48,
  card: {
    hero: "/campaign/makeover-2612/1-1x1.jpg",
    title: "New Year Makeover",
    price: "79,000 บาท / แพ็กเกจ",
    was: "มูลค่ารวม 126,060",
    lines: ["ร้อยไหมยกกระชับ ไม่จำกัดเส้น + ฟิลเลอร์ 4 cc ทั่วหน้า (แบ่งฉีดได้ 2 ครั้ง)", "+ เซตผิวดารา · Synergy ไม่จำกัดช็อต · Microneedle ×3 · ปรับกรอบหน้า · Treatment Premium ×3 · ดริปผิว GLOW ×3", "ซื้อเป็นของขวัญได้ · 10 สิทธิ์ จองถึง 31 ธ.ค. · ใช้ภายใน 28 ก.พ. 70 · ผ่อน 0% 10 เดือน"],
    claimText: "ขอรับสิทธิ์ New Year Makeover 79,000 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: MAKEOVER_MSG,
  ask: "ขอรับสิทธิ์ New Year Makeover 79,000 ค่ะ",
  kb: "New Year Makeover package: book 12–31 Dec 2026, 79,000 THB (total value 126,060, save 47,060; 0% installment 7,900/month x 10). Value breakdown at clinic list prices: thread lift 34,900; filler 4 cc 39,960 (9,990/cc); Synergy Dotting 12,900; star-skin set 4,900; microneedle 3 x 3,500 = 10,500; toxin program 1 area 4,900; Treatment Premium 3 x 2,500 = 7,500; GLOW drip 3 x 3,500 = 10,500, 10 places, must be used by 28 Feb 2027. Includes BOTH thread lift with unlimited threads (number as the doctor assesses, no per-thread charge) AND 4 cc full-face filler by Dr. Bas (can be split into 2 sessions within the validity period), plus star-skin set x1, Synergy Dotting (2 energies) x1 with unlimited shots (as the doctor assesses), microneedle x3, a botulinum-toxin program for face contour/wrinkles (1 area), Treatment Premium x3, GLOW skin drip x3. Can be bought as a gift for someone else (tell the team the recipient name). 0% installment up to 10 months with participating cards. Doctor assesses first; results vary. Deposit option: a 10,000 THB deposit paid within 48 hours of claiming locks the place and adds Red Light x3; the balance is paid on the treatment day.",
  categories: ["ฟิลเลอร์", "ยกกระชับ"],
  interest: "makeover|แพ็ก|ร้อยไหม|ฟิลเลอร์|ยกกระชับ|ปีใหม่|ของขวัญ",
}, {
  key: "wallet-boost-2612",
  label: "New Year Wallet Boost · โบนัสเติม Wallet สูงสุด +20% + 10 คนแรกแถมดริป GLOW (ถึง 31 ธ.ค.)",
  from: "2026-12-17T00:00:00+07:00",
  until: "2026-12-31T23:59:59+07:00",
  trigger: /wallet|วอลเล็ต|วอเลท|เติมเงิน|boost/i,
  image: "/campaign/wallet-boost-2612/1-1x1.jpg",
  preview: "/campaign/wallet-boost-2612/1-1x1-p.jpg",
  limit: 10, holdHours: 48,
  card: {
    hero: "/campaign/wallet-boost-2612/1-1x1.jpg",
    title: "New Year Wallet Boost",
    price: "เติม 75,000 ได้ 90,000",
    lines: ["Silver เติม 50,000 ได้ 55,000 · Gold เติม 75,000 ได้ 90,000 · Platinum เติม 150,000 ได้ 180,000", "10 คนแรกที่ชำระภายใน 48 ชม. หลังกดรับสิทธิ์ แถมดริปผิว GLOW 1 ครั้ง (ใช้กับการจอง Makeover ได้)", "ถึง 31 ธ.ค. 69 · เครดิตใช้ได้ 2 ปี ทุกโปรแกรมในคลินิก"],
    claimText: "ขอรับสิทธิ์ New Year Wallet Boost ค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: WALLET_BOOST_MSG,
  ask: "ขอรับสิทธิ์ New Year Wallet Boost ค่ะ",
  kb: "New Year Wallet Boost, 17–31 Dec 2026: Vinfinity Wallet top-up bonus raised — Silver pay 50,000 get 55,000 (normally 52,500); Gold pay 75,000 get 90,000 (normally 82,500); Platinum pay 150,000 get 180,000 (normally 172,500). Credit valid 2 years, usable for every program at the clinic. Extra: the first 10 people who claim and then pay within 48 hours (a Wallet top-up of any package, or the New Year Makeover 79,000 in full or its 10,000 deposit) get one GLOW skin drip (normally 3,500). The team sends payment details after the claim and confirms the slip.",
  categories: [],
  interest: "wallet|เติม|โบนัส|ปีใหม่|ของขวัญ",
}, {
  key: "re2o-first5",
  label: "Re2O 5 เคสแรก 16,900 (เคสรีวิว PRE/POST) · ถึง 31 ม.ค. 70",
  from: "2026-12-21T00:00:00+07:00",
  until: "2027-01-31T23:59:59+07:00",
  trigger: /re2o|รีทูโอ|ecm|camera.?ready/i,
  image: "/campaign/re2o-2612e/1-1x1.jpg",
  preview: "/campaign/re2o-2612e/1-1x1-p.jpg",
  limit: 5, holdHours: 48,
  card: {
    hero: "/campaign/re2o-2612e/1-1x1.jpg",
    title: "Re2O · 5 เคสแรก",
    price: "16,900 บาท (1 ครั้ง ทั่วหน้า)",
    was: "ราคาทดลอง 19,900 · ปกติ 22,900",
    lines: ["เฉพาะ 5 เคสแรก ที่ยินยอมให้คลินิกใช้ภาพ PRE/POST เป็นเคสรีวิว", "นัดทำภายใน 31 ม.ค. 70 · แพทย์ประเมินผิวก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล"],
    claimText: "ขอรับสิทธิ์ Re2O 5 เคสแรก 16,900 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: RE2O_MSG,
  ask: "ขอรับสิทธิ์ Re2O 5 เคสแรก 16,900 ค่ะ",
  kb: "Re2O first-5 review cases: the first 5 people who claim get Re2O 1 session (full face, 1 vial) at 16,900 instead of the 19,900 trial price (normally 22,900), on condition that they consent to the clinic using their PRE/POST photos as review cases; treatment by 31 Jan 2027; claim held 48 hours. After the 5 places are taken, the trial price 19,900 applies.",
  categories: ["สกินบูสเตอร์"],
  interest: "re2o|สกินบูสเตอร์|ผิว|รูขุมขน|ผิวฉ่ำ",
}, {
  key: "re2o-2612",
  label: "Re2O ECM Skin Booster · ราคาทดลองครั้งแรก 19,900 (ถึง 31 ม.ค. 70)",
  from: "2026-12-21T00:00:00+07:00",
  until: "2027-01-31T23:59:59+07:00",
  trigger: /re2o|รีทูโอ|ecm|camera.?ready/i,
  image: "/campaign/re2o-2612e/1-1x1.jpg",
  preview: "/campaign/re2o-2612e/1-1x1-p.jpg",
  card: {
    hero: "/campaign/re2o-2612e/1-1x1.jpg",
    title: "Re2O ECM Skin Booster",
    price: "ทดลองครั้งแรก 19,900 บาท",
    was: "ปกติ 22,900",
    lines: ["คอร์ส 3 ครั้ง 59,900 · ก่อนวันสำคัญ 27,900 · Camera-Ready Skin 79,900", "แพทย์ประเมินผิวและถ่ายภาพ PRE ก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล"],
    claimText: "ขอรับสิทธิ์ราคาทดลอง Re2O 19,900 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: RE2O_MSG,
  ask: "ขอรับสิทธิ์ราคาทดลอง Re2O 19,900 ค่ะ",
  kb: "Re2O ECM skin booster (new, Dec 2026): ECM from human acellular dermal matrix (hADM) containing collagen, elastin and hyaluronic acid in one injection; full face about 30 minutes with numbing cream; possible redness or needle marks for 1–3 days. Prices: first-try Re2O 1 session (1 vial, full face) 19,900 (normally 22,900, first time only); Event Ready = Re2O 1 vial + HA Glow Booster 1 session 27,900, best 2–3 weeks before an event; Re2O course 3 sessions 4 weeks apart 59,900 (normally 68,700); Signature Camera-Ready Skin = Re2O 3 sessions + Vitaran 1 session + HA Glow Booster 1 session + Face Architecture Report with PRE/POST photos 79,900. Suits uneven texture, large pores, thin skin, fine lines. Deep folds or volume loss should be assessed for facial structure first. The doctor assesses and takes PRE photos before every course.",
  categories: ["สกินบูสเตอร์"],
  interest: "re2o|สกินบูสเตอร์|ผิว|รูขุมขน|ผิวฉ่ำ",
}, {
  key: "prestige-gift-2612",
  label: "Prestige Gift Wallet · บัตรของขวัญองค์กร (รับออเดอร์ถึง 31 ธ.ค. 69)",
  from: "2026-12-23T00:00:00+07:00",
  until: "2026-12-31T23:59:59+07:00",
  trigger: /prestige|บัตรของขวัญ\s*(องค์กร|พนักงาน|บริษัท)|ของขวัญ\s*(ให้|สำหรับ)?\s*(พนักงาน|ลูกน้อง|ทีม)|gift\s*card|corporate\s*gift/i,
  image: "/campaign/prestige-gift-2612/1-1x1.jpg",
  preview: "/campaign/prestige-gift-2612/1-1x1-p.jpg",
  card: {
    hero: "/campaign/prestige-gift-2612/1-1x1.jpg",
    title: "Prestige Gift Wallet",
    price: "Prestige 10 · จ่าย 100,000 ได้ 10 ใบ × 11,500",
    lines: ["Prestige 5 · 50,000 → 5 × 11,000 · Prestige 20 · 200,000 → 20 × 12,000 · Black Card จ่าย 30,000 → 1 ใบ × 36,000", "สแกน QR เครดิตเข้า Wallet ผู้รับทันที · ใช้ทุกโปรแกรม 12 เดือน · ผู้มอบไม่เห็นข้อมูลการรักษา"],
    claimText: "ขอรับสิทธิ์ Prestige Gift Wallet สำหรับองค์กรค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: "Prestige Gift Wallet · บัตรของขวัญ Vinfinity Wallet สำหรับผู้บริหารมอบให้ทีม",
  ask: "ขอรับสิทธิ์ Prestige Gift Wallet สำหรับองค์กรค่ะ",
  kb: "Prestige Gift Wallet (corporate New Year gift cards, orders until 31 Dec 2026): an executive or company buys prepaid Vinfinity Wallet gift cards for staff. Prestige 5: pay 50,000, get 5 cards of 11,000 each, giver's name on the cards. Prestige 10: pay 100,000, get 10 cards of 11,500, plus one GLOW skin drip for the giver. Prestige 20: pay 200,000, get 20 cards of 12,000, plus 10,000 in the giver's own Wallet. Black Card: 30,000 per card, worth 36,000, Dr. Bas assesses and plans personally. Each card has its own QR/code; scanning it in LINE credits the recipient's own Wallet once; valid 12 months for every program at the clinic; includes a doctor consultation; not exchangeable for cash. Privacy: the giver only sees how many cards were activated, never who had what treatment. Digital cards can be sent the same day as payment; printed cards in a gift box on request. The team confirms the order and payment.",
  categories: [],
  interest: "ของขวัญ|พนักงาน|องค์กร|บริษัท|gift",
}, {
  key: "sd-xmas-2612",
  label: "Christmas Eve · Synergy Dotting ไม่จำกัดช็อต หน้า+เหนียง+คอ 11,990 + ของแถม 1 รายการ (ถึง 25 ธ.ค.)",
  from: "2026-12-24T00:00:00+07:00",
  until: "2026-12-25T23:59:59+07:00",
  trigger: /synergy|ซินเนอร์จี|dotting|ดอทติ้ง|ยก\s*ยุบ|คริสต์?มาส|christmas|xmas/i,
  image: "/campaign/sd-xmas-2612b/1-1x1.jpg",
  preview: "/campaign/sd-xmas-2612b/1-1x1-p.jpg",
  card: {
    hero: "/campaign/sd-xmas-2612b/1-1x1.jpg",
    title: "Synergy Dotting · Christmas Eve",
    price: "11,990 บาท · หน้า + เหนียง + คอ",
    was: "ปกติเฉพาะหน้า 12,900",
    lines: ["หัว SD: MFU ยกลึกถึงชั้น SMAS + RF กระชับชั้นผิว ใน 1 ช็อต · ไม่จำกัดช็อต (ตามแพทย์ประเมิน)", "เลือกของแถม 1: ฟิลเลอร์ 1 cc / Vitaran (PN) 1 ครั้ง / Ejal40 1 ครั้ง", "ชำระเต็มจำนวน · ใช้ได้ภายใน 12 เดือน · จองภายใน 25 ธ.ค. 69"],
    claimText: "ขอรับสิทธิ์ Synergy Dotting Christmas Eve 11,990 ค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: SD_XMAS_MSG,
  ask: "ขอรับสิทธิ์ Synergy Dotting Christmas Eve 11,990 ค่ะ",
  kb: "Christmas Eve special (book 24–25 Dec 2026): Vinfinity Synergy Dotting with 2 energies in one session, unlimited shots (number of shots as the doctor assesses), covering face + double chin (เหนียง) + neck, one price 11,990 THB (normal price for the face alone is 12,900). Choose ONE free gift: filler 1 cc (normally 9,990), Vitaran (PN) 1 session (normally 9,990), or Ejal40 bio-remodelling 1 session (normally 8,900). Full payment required to book; use within 12 months; can be bought as a gift. How it works: the SD (Synergy Dotting) tip delivers MFU (micro-focused ultrasound) to the deep SMAS layer for lifting and collagen stimulation, and RF (radiofrequency) to the dermis and subcutaneous fat for tightening, so the jawline and double chin look firmer — both energies in one shot. Doctor assesses first; results vary.",
  categories: ["ยกกระชับ"],
  interest: "synergy|ยกกระชับ|เหนียง|คอ|ยก|กระชับ",
}, {
  key: "tightan-waitlist",
  label: "ULTRASKIN TIGHTAN (HIFU ใหม่) · ลงชื่อรอรับสิทธิ์ก่อนใคร",
  from: "2026-12-24T00:00:00+07:00",
  until: "2027-01-31T23:59:59+07:00",
  trigger: /tightan|ไทแทน|ไทท์แทน|hifu|ไฮฟู/i,
  image: "/campaign/tightan-2612/1-4x5.jpg",
  preview: "/campaign/tightan-2612/1-4x5-p.jpg",
  card: {
    hero: "/campaign/tightan-2612/1-4x5.jpg",
    title: "ULTRASKIN TIGHTAN · Coming Soon",
    price: "ลงชื่อรอรับสิทธิ์ก่อนใคร",
    lines: ["HIFU รุ่นใหม่ 5 ระดับความลึก 1.5–9.0 มม. · Dot + Linear · หัว PEN จุดเล็ก", "เมื่อเปิดตัว ทีมงานจะแจ้งราคาเปิดตัวให้คุณก่อนใคร"],
    claimText: "ขอรับสิทธิ์ลงชื่อรอ TIGHTAN ก่อนใครค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: "ULTRASKIN TIGHTAN · HIFU รุ่นใหม่ เปิดตัวเร็ว ๆ นี้ที่ Vinfinity Clinic",
  ask: "ขอรับสิทธิ์ลงชื่อรอ TIGHTAN ก่อนใครค่ะ",
  kb: "ULTRASKIN TIGHTAN (coming soon, launch date and price not announced yet): an upgraded HIFU (high-intensity focused ultrasound) device for non-surgical lifting and tightening. Focused ultrasound heats a precise point (60–80°C) in the target layer without damaging the skin surface, forming thermal coagulation points (e.g. in the SMAS) for immediate tightening, then collagen and elastin regeneration over the following weeks. Cartridges for 5 depths: 1.5, 3.0, 4.5 mm (face), 6.0 and 9.0 mm (body areas such as abdomen, thighs, upper arms); Dot mode for focused lifting of jawline/cheeks/marionette lines, Linear mode for wide even delivery over cheeks and double chin; a PEN tip for small curved areas such as around the eyes. About 300 shots take 5–6 minutes. Usually mild heat or slight itching; bony areas like the forehead may feel more. Some tightening may be noticed right away, elasticity improves over 2–3 weeks, best results around 2 months. No downtime: makeup and face washing the same day; avoid sauna, alcohol and smoking for a few days. Not suitable within 4 weeks of filler/botulinum toxin, 3 months of thread lift, during breastfeeding, or with active infection in the area; the doctor screens first. Customers can join the waitlist to hear the launch offer first; do not quote a price.",
  categories: ["ยกกระชับ"],
  interest: "hifu|ยกกระชับ|เหนียง|กรอบหน้า",
}, {
  key: "wish-2612",
  label: "Wish ปีใหม่จากหมอบาส · โปรลับลูกค้าเก่า บอก 1 อย่าง หมอจัดราคาเฉพาะคุณ (ถึง 31 ธ.ค.)",
  from: "2026-12-25T00:00:00+07:00",
  until: "2026-12-31T23:59:59+07:00",
  trigger: /\bwish\b|วิช/i,
  image: "/campaign/wish-2612b/1-1x1.jpg",
  preview: "/campaign/wish-2612b/1-1x1-p.jpg",
  holdHours: 48,
  card: {
    hero: "/campaign/wish-2612b/1-1x1.jpg",
    title: "Wish ปีใหม่จากหมอบาส",
    price: "บอก 1 อย่าง · หมอจัดราคาลับเฉพาะคุณ",
    lines: ["ฟิลเลอร์ · ยกกระชับ · ผิว · ปรับรูปหน้า · ดริป", "หมอส่งราคาลับภายในวันเดียวกัน · ชำระภายใน 48 ชม. · นัดทำได้ถึง 31 ธ.ค."],
    claimText: "ขอรับสิทธิ์ Wish ปีใหม่จากหมอบาสค่ะ",
    detailUrl: "https://vinfinityclinic.com/price/?utm_source=line&utm_medium=promo",
  },
  text: WISH_MSG,
  ask: "ขอรับสิทธิ์ Wish ปีใหม่จากหมอบาสค่ะ",
  kb: "Wish ปีใหม่จากหมอบาส (existing customers, until 31 Dec 2026): the customer tells Dr. Bas ONE program they want before New Year (e.g. filler, lifting, skin, face contouring, drip) and the doctor personally sends back a private price the same day. NEVER quote, estimate or negotiate a price for this offer yourself, and never promise a discount amount: only ask which program/area they want, thank them, and say Dr. Bas will send their private price today. Conditions: one wish per person, pay in full within 48 hours of receiving the price, treatment by 31 Dec, cannot be combined with other promotions; the doctor assesses first.",
  categories: [],
  interest: "",
}];







export const activePromos = (now = new Date()) =>
  PROMOS.filter((p) => (!p.from || now.getTime() >= new Date(p.from).getTime()) && now.getTime() <= new Date(p.until).getTime());
/** Running promos plus those that ended in the last 3 weeks (their held seats still need the staff panel). */
export const panelPromos = (now = new Date()) =>
  PROMOS.filter((p) => (!p.from || now.getTime() >= new Date(p.from).getTime()) && now.getTime() <= new Date(p.until).getTime() + 21 * 864e5);
export const promoByKey = (key: string | null | undefined) => PROMOS.find((p) => p.key === key) ?? null;

/** Lines for the AI prompt (web chat and lead drafts); empty when nothing runs. */
export function promoKb(now = new Date()) {
  const lines = [...activePromos(now).map((p) => `- ${p.kb}`), refEventKb(now)].filter(Boolean);
  return lines.length ? `Current promotions (valid now, quote exactly):\n${lines.join("\n")}` : "";
}

const t = (text: string, o: Record<string, unknown> = {}) => ({ type: "text", text, wrap: true, ...o });

/** A promo as LINE messages: a card with a claim button for limited promos, otherwise image + text with a reply button. */
export function promoMessages(p: Promo, left?: number | null): Msg[] {
  if (p.card) {
    const [hero] = absImages([p.card.hero]);
    const c = p.card;
    const urgent = left != null && p.limit ? [t(`🔥 เหลืออีก ${left} สิทธิ์ จาก ${p.limit}`, { weight: "bold", size: "sm", color: "#F2622A" })] : [];
    return [{ type: "flex", altText: `${c.title} ${c.price} · สิทธิ์จำกัด`, contents: { type: "bubble",
      ...(hero ? { hero: { type: "image", url: hero, size: "full", aspectRatio: "1:1", aspectMode: "cover", action: { type: "message", label: "รับสิทธิ์", text: c.claimText } } } : {}),
      body: { type: "box", layout: "vertical", spacing: "sm", paddingAll: "18px", contents: [
        t(c.title, { weight: "bold", size: "md", color: NAVY }),
        ...urgent,
        { type: "box", layout: "baseline", spacing: "sm", contents: [t(c.price, { weight: "bold", size: "xl", color: NAVY, flex: 0 }), ...(c.was ? [t(c.was, { size: "xs", color: MUTED, decoration: "line-through", flex: 0 })] : [])] },
        ...c.lines.map((l) => t(l, { size: "xs", color: MUTED })),
      ] },
      footer: { type: "box", layout: "vertical", spacing: "sm", contents: [
        { type: "button", style: "primary", color: NAVY, action: { type: "message", label: "กดรับสิทธิ์", text: c.claimText } },
        ...(c.detailUrl ? [{ type: "button", style: "link", action: { type: "uri", label: "ดูรายละเอียด", uri: c.detailUrl } }] : []),
        { type: "button", style: "link", action: { type: "message", label: "🎁 ชวนเพื่อน รับเครดิต", text: "ชวนเพื่อน" } },
      ] } } }];
  }
  const [img] = absImages([p.image]);
  const [pre] = absImages([p.preview]);
  return [...(img ? [image(img, pre)] : []), broadcastText(p.text, true, p.ask)];
}

const LIVE = `(pc.status = 'confirmed' or (pc.status = 'held' and (pc.expires_at > $2 or exists (select 1 from appointments a
  where a.client_id = pc.client_id and a.created_at between pc.created_at and pc.expires_at and a.status not in ('cancelled','no_show')))))`;

/** Seats taken right now (held and not expired, booked, or confirmed by staff). */
export async function seatsUsed(p: Promo, now = new Date()) {
  return Number((await one(`select count(*)::int n from promo_claims pc where pc.promo_key = $1 and ${LIVE}`, [p.key, now.toISOString()]))?.n ?? 0);
}

/** "กดรับสิทธิ์": takes a seat for `holdHours`, or says it is already theirs, or that all seats are gone. */
export async function claimPromo(clientId: number, userId: string, p: Promo, now = new Date()): Promise<Msg[]> {
  const limit = p.limit ?? 0;
  const nowIso = now.toISOString();
  const book = bookUrl(userId, { src: `promo_${p.key}` });
  const fmt = (d: Date) => `${thaiDate(d)} ${thaiTime(d)}`;
  const mine = await one(`select pc.*, ${LIVE} as live from promo_claims pc where pc.promo_key = $1 and pc.client_id = $3 and pc.status <> 'released' order by pc.id desc limit 1`, [p.key, nowIso, clientId]);
  const card = (title: string, lines: string[], buttons: unknown[]): Msg => ({ type: "flex", altText: title, contents: { type: "bubble",
    body: { type: "box", layout: "vertical", spacing: "sm", paddingAll: "18px", contents: [t(title, { weight: "bold", size: "md", color: NAVY }), ...lines.map((l) => t(l, { size: "sm", color: MUTED }))] },
    footer: { type: "box", layout: "vertical", spacing: "sm", contents: buttons } } });
  const bookBtn = { type: "button", style: "primary", color: NAVY, action: { type: "uri", label: "เลือกวันนัด", uri: book } };
  const callBtn = { type: "button", style: "link", action: { type: "message", label: "ให้ทีมติดต่อกลับ", text: "สะดวกให้ทีมติดต่อกลับค่ะ" } };
  const shareBtn = { type: "button", style: "link", action: { type: "message", label: "🎁 ชวนเพื่อน รับเครดิต", text: "ชวนเพื่อน" } };
  if (mine?.live) {
    return [card(`สิทธิ์ที่ ${mine.seat} เป็นของคุณอยู่แล้วค่ะ`, [`${p.card?.title ?? p.label} ${p.card?.price ?? ""}`.trim(), mine.status === "held" ? `เลือกวันนัดได้ถึง ${fmt(new Date(mine.expires_at))}` : "ทีมยืนยันสิทธิ์แล้ว แล้วพบกันที่คลินิกค่ะ"], [bookBtn, callBtn])];
  }
  if (mine && !mine.live) await q("update promo_claims set status = 'released', done_at = now() where id = $1", [mine.id]);
  const used = await seatsUsed(p, now);
  if (used >= limit) {
    await logTouch(clientId, "out", "promo_full", p.key);
    return [card("สิทธิ์ครบแล้วค่ะ 🙏", [`${p.card?.title ?? p.label} ${p.card?.price ?? ""} ครบ ${limit} สิทธิ์แล้ว`, "ถ้ามีสิทธิ์คืน ทีมจะทักกลับมาตามลำดับค่ะ หรือนัดปรึกษาคุณหมอก่อนได้เลย"], [{ ...bookBtn, action: { type: "uri", label: "นัดปรึกษาคุณหมอ", uri: book } }])];
  }
  const expires = new Date(now.getTime() + (p.holdHours ?? 48) * 3600e3);
  const seat = used + 1;
  await q("insert into promo_claims(promo_key, client_id, seat, expires_at, created_at) values ($1,$2,$3,$4,$5)", [p.key, clientId, seat, expires.toISOString(), nowIso]);
  await logTouch(clientId, "in", "promo_claim", p.key);
  if (!(await one("select 1 from touchpoints where client_id = $1 and kind in ('promo','promo_manual') and body = $2", [clientId, p.key]))) await logTouch(clientId, "out", "promo", p.key);
  await notifyStaff(`🎁 มีคนกดรับสิทธิ์ ${p.label} · สิทธิ์ที่ ${seat}/${limit} · ${process.env.APP_URL || ""}/staff/leads#promo`, `claim:${p.key}:${clientId}`).catch(() => false);
  return [card(`🎉 สิทธิ์ที่ ${seat} จาก ${limit} เป็นของคุณแล้วค่ะ`, [
    `${p.card?.title ?? p.label} ${p.card?.price ?? ""}${p.maxPer ? ` (${p.maxPer})` : ""}`.trim(),
    `กรุณาเลือกวันนัดภายใน ${fmt(expires)} ถ้าเลยเวลา สิทธิ์จะส่งต่อให้คนถัดไปค่ะ`,
    `เหลืออีก ${Math.max(0, limit - seat)} สิทธิ์`,
  ], [bookBtn, callBtn, shareBtn])];
}

/** Pay-in-full offer: lock it for this person, ask for payment by p.payBy, tell the team. One lock per person. */
export async function payClaim(clientId: number, p: Promo, now = new Date()): Promise<Msg[]> {
  const by = new Date(p.payBy!);
  const deadline = `${thaiDate(by)} ${thaiTime(by)}`;
  const mine = await one("select seat from promo_claims where promo_key = $1 and client_id = $2 and status <> 'released' order by id desc limit 1", [p.key, clientId]);
  let seat = mine?.seat as number | undefined;
  if (!mine) {
    seat = (await seatsUsed(p, now)) + 1;
    await q("insert into promo_claims(promo_key, client_id, seat, expires_at, created_at) values ($1,$2,$3,$4,$5)", [p.key, clientId, seat, by.toISOString(), now.toISOString()]);
    await logTouch(clientId, "in", "promo_claim", p.key);
    await notifyStaff(`💳 ${p.label} · มีคนกดรับสิทธิ์ (รายที่ ${seat}) รอโอนภายใน ${deadline} · ส่งยอด/เลขบัญชีให้ลูกค้า · ${process.env.APP_URL || ""}/staff/leads?promo=${p.key}#promo`, `claim:${p.key}:${clientId}`).catch(() => false);
  }
  return [{ type: "flex", altText: "ล็อกสิทธิ์ให้แล้วค่ะ", contents: { type: "bubble",
    body: { type: "box", layout: "vertical", spacing: "sm", paddingAll: "18px", contents: [
      t(mine ? "ล็อกสิทธิ์ไว้ให้แล้วค่ะ ✨" : "รับทราบค่ะ ล็อกสิทธิ์ให้แล้ว ✨", { weight: "bold", size: "md", color: NAVY }),
      t(`${p.card?.title ?? p.label} ${p.card?.price ?? ""}`.trim(), { size: "sm", color: MUTED }),
      ...(p.card?.lines.slice(0, 1) ?? []).map((l) => t(l, { size: "sm", color: MUTED })),
      t(`กรุณาชำระเต็มจำนวนภายใน ${deadline} แล้วส่งสลิปในแชตนี้ได้เลยค่ะ`, { size: "sm", color: NAVY, weight: "bold" }),
      t("ทีมจะส่งยอดและเลขบัญชีให้ในแชตนี้ แล้วนัดวันฉีดให้หลังชำระค่ะ", { size: "sm", color: MUTED }),
    ] },
    footer: { type: "box", layout: "vertical", spacing: "sm", contents: [
      { type: "button", style: "primary", color: NAVY, action: { type: "message", label: "ขอเลขบัญชีโอน", text: "ขอเลขบัญชีสำหรับโอนค่ะ" } },
    ] } } }];
}

/**
 * Free replies for a running promo. Shows the promo once per person when they ask about it (always when they ask for
 * "โปร" directly, e.g. the rich-menu tile), takes a seat when they press the claim button. Never to a complaint.
 */
export async function promoReply(clientId: number, text: string, now = new Date(), userId = ""): Promise<Msg[] | null> {
  const x = (text || "").trim();
  if (!x || x.length > 300 || NOT_SALES.test(x)) return null;
  const gn = giftNotice(x, now);
  if (gn) return gn;
  const act = activePromos(now);
  const generic = GENERIC.test(x);
  if (!act.length) return generic ? [{ type: "text", text: "ตอนนี้ยังไม่มีโปรใหม่ค่ะ ติดตามได้ที่เมนูนี้เร็วๆ นี้นะคะ 😊 ระหว่างนี้ปรึกษาคุณหมอหรือดูราคาได้จากเมนูด้านล่างเลยค่ะ" }] : null;
  const pub = act.filter((y) => !y.private);
  const p = act.find((y) => y.trigger.test(x)) ?? (generic || CLAIM.test(x) || (x.length <= 24 && BARE.test(x)) ? pub.find((y) => y.limit) ?? pub[0] : undefined);
  if (!p) return null;
  if (p.payBy && CLAIM.test(x)) return payClaim(clientId, p, now);
  if (p.limit && CLAIM.test(x)) return claimPromo(clientId, userId, p, now);
  if (generic) { // asked for the promos: show every running one (max 2 so the reply stays within 5 messages)
    const out = pub.slice(0, 2).flatMap((y) => promoMessages(y));
    for (const y of pub.slice(0, 2)) await logTouch(clientId, "out", "promo", y.key);
    return out;
  }
  if (await one("select 1 from touchpoints where client_id = $1 and kind in ('promo','promo_manual') and body = $2", [clientId, p.key])) return null;
  await logTouch(clientId, "out", "promo", p.key);
  return promoMessages(p);
}

/** Added to the welcome message for new friends while a promo runs (max 2 messages). */
export async function promoForWelcome(clientId: number, now = new Date()): Promise<Msg[]> {
  const pub = activePromos(now).filter((y) => !y.private);
  const p = pub.find((y) => y.limit) ?? pub[0];
  if (!p) return [];
  await logTouch(clientId, "out", "promo", p.key);
  return promoMessages(p).slice(-2);
}

/** Claims for the staff panel. */
export async function promoClaims(p: Promo, now = new Date()) {
  return q(`select pc.*, ${LIVE} as live, c.name, c.display_name, c.phone, c.line_user_id,
      exists (select 1 from appointments a where a.client_id = pc.client_id and a.created_at >= pc.created_at and a.status not in ('cancelled','no_show')) as booked
    from promo_claims pc left join clients c on c.id = pc.client_id where pc.promo_key = $1 order by pc.id`, [p.key, now.toISOString()]);
}

/**
 * People worth a personal message, best first: those who asked about it themselves (a direct follow-up),
 * then past clients of the same kind of treatment who agreed to marketing. Anyone who declined marketing is left out.
 */
export async function promoProspects(p: Promo, limit = 50) {
  return q(`with base as (
      select c.id, c.name, c.display_name, c.phone, c.line_user_id,
        (select k.granted from consents k where k.client_id = c.id and k.type = 'marketing' order by k.created_at desc, k.id desc limit 1) as mk,
        (select string_agg(distinct t.name, ', ') from treatments t left join catalog k on k.id = t.catalog_id
          where t.client_id = c.id and (k.category = any($2) or t.name ~* $3)) as did,
        (select max(t.done_at) from treatments t left join catalog k on k.id = t.catalog_id
          where t.client_id = c.id and (k.category = any($2) or t.name ~* $3)) as did_at,
        (select max(x.created_at) from touchpoints x where x.client_id = c.id and x.direction = 'in' and x.kind = 'message' and x.body ~* $3) as asked_at,
        (select x.body from touchpoints x where x.client_id = c.id and x.direction = 'in' and x.kind = 'message' and x.body ~* $3 order by x.created_at desc limit 1) as asked,
        (select l.interest from leads l where l.client_id = c.id and l.interest ~* $3 order by l.id desc limit 1) as interest,
        (select max(x.created_at) from touchpoints x where x.client_id = c.id and x.direction = 'in') as last_in,
        (select max(x.created_at) from touchpoints x where x.client_id = c.id and x.kind in ('promo','promo_manual') and x.body = $1) as sent_at,
        (select x.kind from touchpoints x where x.client_id = c.id and x.kind in ('promo','promo_manual') and x.body = $1 order by x.created_at desc limit 1) as sent_how
      from clients c where c.line_user_id is not null and c.followed)
    select b.*, (b.asked_at is not null or b.interest is not null) as inquired,
      exists (select 1 from appointments a where a.client_id = b.id and a.status not in ('cancelled','no_show') and a.created_at >= b.sent_at) as booked
    from base b
    where coalesce(b.mk, true) and (b.asked_at is not null or b.interest is not null or (b.did is not null and b.mk))
    order by (b.sent_at is not null), (b.asked_at is not null or b.interest is not null) desc, greatest(b.asked_at, b.did_at, b.last_in) desc nulls last
    limit $4`, [p.key, p.categories, p.interest, limit]);
}

/** Sent / replied / booked for one promo, counting both the auto-reply and the manual sends. */
export async function promoStats(p: Promo) {
  return (await one(`with s as (select client_id, min(created_at) at, bool_or(kind = 'promo') auto from touchpoints
      where kind in ('promo','promo_manual') and body = $1 group by client_id)
    select count(*)::int sent, count(*) filter (where auto)::int auto,
      count(*) filter (where exists (select 1 from touchpoints t where t.client_id = s.client_id and t.direction = 'in' and t.created_at > s.at))::int replied,
      count(*) filter (where exists (select 1 from appointments a where a.client_id = s.client_id and a.created_at >= s.at and a.status not in ('cancelled','no_show')))::int booked
    from s`, [p.key])) ?? { sent: 0, auto: 0, replied: 0, booked: 0 };
}

/** Placeholder in a campaign message that becomes the live number of seats left when it is sent. */
export const LEFT_TOKEN = "{เหลือ}";

/**
 * Campaign images may carry a promo marker: "promo:<key>" (card) or "promo:<key>@left" (card + live seats left).
 * At send time "@left" becomes the real number ("@7") and {เหลือ} in the text is filled in. Throws promo_full / promo_closed.
 */
export async function resolvePromoMarker(images: string[], message: string, now = new Date()) {
  const m = images.find((u) => u.startsWith("promo:"));
  if (!m) return { images, message };
  const extras = images.filter((u) => /^https:\/\//.test(u)).slice(0, 3); // optional photos sent before the promo card
  const [key, flag] = m.slice(6).split("@");
  const p = promoByKey(key);
  if (!p || !activePromos(now).includes(p)) throw new Error("promo_closed");
  if (flag !== "left" || !p.limit) return { images: [`promo:${p.key}`, ...extras], message: message.split(LEFT_TOKEN).join("") };
  const left = Math.max(0, p.limit - (await seatsUsed(p, now)));
  if (left <= 0) throw new Error("promo_full");
  return { images: [`promo:${p.key}@${left}`, ...extras], message: message.split(LEFT_TOKEN).join(String(left)) };
}

/** "promo:<key>@7" → the promo and its seats-left number (null when none). */
export function parsePromoMarker(images: unknown): { promo: Promo; left: number | null } | null {
  const m = (Array.isArray(images) ? images : []).find((u): u is string => typeof u === "string" && u.startsWith("promo:"));
  if (!m) return null;
  const [key, n] = m.slice(6).split("@");
  const promo = promoByKey(key);
  return promo ? { promo, left: n && /^\d+$/.test(n) ? Number(n) : null } : null;
}

/** A seat taken outside the button (chat, phone, walk-in): recorded by staff so the counter and "เหลือ X" stay true. */
export async function addManualClaim(p: Promo, o: { clientId?: number | null; note?: string; staffId?: number | null }, now = new Date()) {
  if (!p.limit) throw new Error("not_limited");
  const used = await seatsUsed(p, now);
  if (used >= p.limit) throw new Error("promo_full");
  await q(`insert into promo_claims(promo_key, client_id, seat, status, expires_at, done_at, done_by, note, created_at) values ($1,$2,$3,'confirmed',$4,$7,$5,$6,$7)`,
    [p.key, o.clientId ?? null, used + 1, new Date(now.getTime() + 30 * 864e5).toISOString(), o.staffId ?? null, (o.note || "").slice(0, 120) || null, now.toISOString()]);
  return used + 1;
}
