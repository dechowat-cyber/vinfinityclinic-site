import { GIFTS } from "./gifts";
// Ready-made image sets for LINE campaigns. Files live in /public/campaign/<key>/ so LINE can fetch them over https.
// Add a set here when marketing hands over a new broadcast; staff pick it on the segments page.

export type MediaSet = { key: string; label: string; images: string[]; previews: string[]; message: string; segment?: string; promo?: string; liveLeft?: boolean; extras?: boolean; invite?: boolean; comeback?: "A" | "B" | "C"; from?: string; until?: string; segmentLabel?: string };

const set = (key: string, label: string, dir: string, n: number, size: string, message: string, segment?: string): MediaSet => ({
  key, label, message, segment,
  images: Array.from({ length: n }, (_, i) => `/campaign/${dir}/${i + 1}-${size}.jpg`),
  previews: Array.from({ length: n }, (_, i) => `/campaign/${dir}/${i + 1}-${size}-p.jpg`),
});

const VITARAN_MSG = `✨ งานผิวตัวดังไตรมาสนี้ — VITARAN (PN Skin Booster)
ผิวโทรม รูขุมขนกว้าง ผิวบางแห้ง ให้ PN ช่วยฟื้นฟูผิวจากภายใน

💙 โปรพิเศษ ซื้อ 4 กล่องขึ้นไป เหลือกล่องละ 8,990.- (2 cc/กล่อง)
ซื้อ 1 กล่อง 9,990.-

แพทย์ประเมินผิวก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล
กดจองคิว หรือพิมพ์ทักแชทนี้ได้เลยค่ะ`;

const HACA_MSG = `✨ HArmonyCa (HA + CaHA) ฟิลเลอร์ไฮบริด
เติมเต็ม + กระชับ ในเข็มเดียว

💙 Early Bird จองภายใน 31 ต.ค. นี้
2 cc เหลือ 36,900.- (ปกติ 59,800.-)
1 cc 29,900.-
หลัง 31 ต.ค. 2 cc ราคา 39,990.-

แพทย์ประเมินโครงหน้าก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล
กดจองคิว หรือพิมพ์ทักแชทนี้ได้เลยค่ะ`;

export const SCULPTRA_MAINT_MSG = `✨ Sculptra Maintenance · สำหรับลูกค้าที่เคยทำ Sculptra กับหมอบาส

💙 15,990.- / ขวด
🎁 แถม Glow Recovery Treatment 1 ครั้ง + Red Light 1 ครั้ง

⏰ ชำระเต็มจำนวนภายในวันนี้ (30 พ.ย.) เท่านั้น
ชำระแล้วนัดวันฉีดกับทีมได้ตามสะดวกค่ะ

แพทย์ประเมินก่อนฉีดทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ทีมจะส่งยอดชำระให้ทันทีค่ะ`;

export const STYLAGE_LIPS_MSG = `💋 NEW IN THAILAND · เปิดตัวฟิลเลอร์ปากตัวใหม่
STYLAGE Special Lips จาก Vivacy ฝรั่งเศส
Vinfinity เป็น 1 ใน 3 คลินิกแรกในประเทศไทย

✨ โควตาพิเศษ: หมอบาสคัดเคสเพื่อนำเสนอในเวทีวิชาการนานาชาติ
💙 9,990.- / 1 cc (ปกติ 18,990.-)
จำนวนจำกัด {สิทธิ์} สิทธิ์ · ถึง 15 ธ.ค. หรือจนกว่าสิทธิ์จะหมด

ผู้รับสิทธิ์ยินยอมให้บันทึกภาพก่อน–หลังเพื่องานวิชาการ
แพทย์ประเมินก่อนฉีดทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ระบบจะบอกทันทีว่าได้สิทธิ์ที่เท่าไรค่ะ`.replace("{สิทธิ์}", "10");

export const WALLET_BOOST_MSG = `✨ NEW YEAR WALLET BOOST · ถึง 31 ธ.ค. นี้เท่านั้น
เติม Vinfinity Wallet ก่อนปีใหม่ ได้โบนัสมากกว่าปกติ

💎 Silver เติม 50,000 ได้ 55,000 (ปกติ 52,500)
💎 Gold เติม 75,000 ได้ 90,000 (ปกติ 82,500)
💎 Platinum เติม 150,000 ได้ 180,000 (ปกติ 172,500)

🎁 10 คนแรกที่ชำระภายใน 48 ชม. หลังกดรับสิทธิ์ แถมดริปผิว GLOW 1 ครั้ง (มูลค่า 3,500)
ใช้กับการจอง New Year Makeover 79,000 ได้ด้วย (ชำระเต็มหรือมัดจำ 10,000)
ตอนนี้เหลือ {เหลือ} สิทธิ์

เครดิตใช้ได้ 2 ปี กับทุกโปรแกรมในคลินิก
👉 กด "กดรับสิทธิ์" ในการ์ดด้านล่าง แล้วทีมงานจะส่งช่องทางชำระให้ค่ะ`;

export const MAKEOVER_R2_MSG = `🔥 ร้อยไหมไม่จำกัดเส้น + ฟิลเลอร์ 4 cc ในแพ็กเดียว
โปรแกรมนี้ครั้งแรกและครั้งเดียว · ใกล้เต็มแล้ว เหลือ {เหลือ} สิทธิ์

🎁 NEW YEAR MAKEOVER 79,000.- (มูลค่ารวม 126,060)
ร้อยไหมยกกระชับ ไม่จำกัดเส้น (จำนวนเส้นตามแพทย์ประเมิน) + ฟิลเลอร์ 4 cc วางแผนทั่วหน้า โดยหมอบาส (แบ่งฉีดได้ 2 ครั้ง)
พร้อมเซตผิวดารา · Synergy Dotting 2 พลังงาน ไม่จำกัดช็อต (ตามแพทย์ประเมิน) · Microneedle 3 ครั้ง · ปรับกรอบหน้า ลดริ้วรอย 1 ตำแหน่ง · Treatment Premium 3 ครั้ง · ดริปผิว GLOW 3 ครั้ง

📸 ดูเคสจริงงานวางแผนทั้งหน้าของหมอบาสในภาพด้านล่าง ละมุน เป็นธรรมชาติ ยังเป็นตัวเอง

🎀 ซื้อเป็นของขวัญให้คนพิเศษได้
⏳ จองภายใน 31 ธ.ค. 69 · ใช้บริการภายใน 28 ก.พ. 70
ผ่อน 0% เดือนละ 7,900.- (10 เดือน กับบัตรที่ร่วมรายการ)
แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ระบบจะบอกทันทีว่าได้สิทธิ์ที่เท่าไรค่ะ`;

export const MAKEOVER_MSG = `🎁 NEW YEAR MAKEOVER · ของขวัญปีใหม่ ให้ตัวเอง และคนที่คุณรัก
แปลงโฉมทั้งหน้า ครบในแพ็กเดียว
มูลค่ารวม 126,060 เหลือ 79,000.- (ประหยัด 47,060)
ผ่อน 0% เหลือเดือนละ 7,900.-

✨ ได้ทั้ง 2 โปรแกรมหลัก
• ร้อยไหมยกกระชับ ไม่จำกัดเส้น (จำนวนเส้นตามแพทย์ประเมิน)
• ฟิลเลอร์ 4 cc วางแผนทั่วหน้า งานละมุน โดยหมอบาส (แบ่งฉีดได้ 2 ครั้ง)

➕ รวมอีก 6 โปรแกรม
เซตผิวดารา · Synergy Dotting 2 พลังงาน ไม่จำกัดช็อต (ตามแพทย์ประเมิน) · Microneedle 3 ครั้ง · ปรับกรอบหน้า ลดริ้วรอย 1 ตำแหน่ง · Treatment Premium 3 ครั้ง · ดริปผิว GLOW 3 ครั้ง

🎀 ซื้อเป็นของขวัญได้ มอบสิทธิ์ให้คนพิเศษ แจ้งชื่อผู้รับสิทธิ์กับทีมงานได้เลย
⏳ 10 สิทธิ์เท่านั้น · จองภายใน 31 ธ.ค. 69 · ใช้บริการภายใน 28 ก.พ. 70
ผ่อน 0% สูงสุด 10 เดือนกับบัตรที่ร่วมรายการ
แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ระบบจะบอกทันทีว่าได้สิทธิ์ที่เท่าไรค่ะ`;

const SCULPTRA_MSG = `✨ SCULPTRA 15,990.- / ขวด (ปกติ 24,995.-)
เพียง 10 สิทธิ์ · 1–15 พ.ย. นี้ · คนละไม่เกิน 2 ขวด
กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ระบบจะบอกทันทีว่าได้สิทธิ์ที่เท่าไร 👇`;

const SCULPTRA_R2 = `🔥 Sculptra 15,990.- เหลืออีก {เหลือ} สิทธิ์ (จาก 10)
ถึง 15 พ.ย. นี้ หรือจนกว่าสิทธิ์จะหมด · คนละไม่เกิน 2 ขวด
ใครกดรับสิทธิ์ไว้แล้ว ไม่ต้องกดซ้ำนะคะ 🙏 ยังไม่ได้กด กด "กดรับสิทธิ์" ในการ์ดด้านล่าง ระบบจะบอกลำดับทันทีค่ะ 👇`;

const FRIENDS_MSG = `🎁 ชวนเพื่อนมาสวยด้วยกัน ตั้งแต่วันนี้ – 15 ธ.ค.
เพื่อนใหม่ได้ปรึกษาฟรี + เครดิต 1,000 บาท · คุณได้เครดิต 1,500 บาทต่อเพื่อน 1 คน
ชวนสำเร็จครบ 3 คน รับ Vitaran 1 cc ฟรี
กด "รับลิงก์ชวนเพื่อนของฉัน" ด้านล่าง แล้วส่งให้เพื่อนได้เลยค่ะ 👇`;

const CB = (group: "A" | "B" | "C", label: string, message: string): MediaSet =>
  ({ key: `comeback-${group.toLowerCase()}`, label: `คิดถึงนะ ${group} · ${label} (การ์ดส่วนตัว + ของขวัญ)`, images: [], previews: [], message, comeback: group });

const E11_MSG = `🎉 11.11 สวยครบ 2 จุด วันนี้วันเดียวค่ะ

คุณหมอประเมินรายเคส แล้วเลือกให้ 2 จาก 3
• ฟิลเลอร์ HA 1 cc
• New Doublo 2.0 หัว Pen ไม่จำกัดช็อต
• Vitaran 1 cc
💙 11,111.- เพียง 11 สิทธิ์ (เหลือ {เหลือ} สิทธิ์)

กดรับสิทธิ์ภายในวันนี้ เข้ารับบริการได้ถึง 30 พ.ย.
แพทย์เป็นผู้เลือก 2 จุดตามการประเมิน · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กดปุ่ม “กดรับสิทธิ์” ในการ์ดด้านล่างได้เลยค่ะ`;

const FC_MSG = `✨ เช็กฟิลเลอร์ก่อนปีใหม่ · โปรแกรมฉีดฟิลเลอร์ HA

ฟิลเลอร์เดิมอาจยังอยู่มากกว่าที่คิด
คุณหมอประเมินก่อนเติมทุกครั้ง บางคนคำตอบคือยังไม่ต้องเติม

💙 8,990.- / cc (ปกติ 9,990.-)
เพียง 20 สิทธิ์ (เหลือ {เหลือ} สิทธิ์) ถึง 31 ธ.ค. นี้
จำนวน cc และตำแหน่งตามการประเมินของแพทย์ · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้
👉 กดปุ่ม “กดรับสิทธิ์” ในการ์ดด้านล่างได้เลยค่ะ`;

const giftMsg = (label: string, head: string) => `🎁 ${head} · กล่องวันที่ ${label} เปิดแล้ว!
เหลือ {เหลือ} สิทธิ์ กดรับได้วันนี้วันเดียว (ถึง 23:59 น.)

👉 กดปุ่ม “กดรับสิทธิ์” ในการ์ดด้านล่าง
ดูปฏิทินทั้งหมด https://vinfinity-line.vercel.app/gifts?s=bc
ใช้สิทธิ์ได้ถึง 31 ม.ค. 70 · แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล · ใช้ร่วมกับโปรอื่นไม่ได้`;
const giftSet = (md: string, head: string) => {
  const g = GIFTS.find((x) => x.md === md)!;
  return { ...set(`${g.key}-card`, `ปฏิทินของขวัญ · กล่องวันที่ ${g.label} · การ์ดกดรับสิทธิ์ (เหลือ X สิทธิ์จริงตอนส่ง)`, g.key, 1, "1x1", giftMsg(g.label, head), "reachable=1"),
    promo: g.key, liveLeft: true, from: g.from, until: g.until };
};

const EMLIFT_MSG = `✨ โปรแกรมใหม่ที่ Vinfinity · โปรแกรม EM Lift
โปรแกรมคลื่นแม่เหล็กไฟฟ้า ไม่ใช้เข็ม ทำได้ทั้งผู้หญิงและผู้ชาย

💙 Early Bird 4,500.- ต่อจุด ต่อครั้ง (ปกติ 5,990.-) ถึง 30 พ.ย. นี้
เลือกจุดได้: หน้าผาก · ใต้ตา · แก้ม · ใต้คาง · คอ · บ่า
คอร์ส 4 ครั้งตามโปรแกรม (สัปดาห์ละครั้ง) 18,000.- ต่อจุด · ปกติ 23,960.-

แพทย์ประเมินก่อนทุกครั้ง · ผลลัพธ์ขึ้นอยู่กับแต่ละบุคคล
สนใจพิมพ์ “EM Lift” หรือตอบกลับวัน-เวลาที่สะดวกได้เลยค่ะ`;

export const MEDIA: MediaSet[] = [
  CB("A", "ถึงรอบโบทูลินัม", `สวัสดีค่ะ {ชื่อ} 😊 ห่างหายไป {ห่าง} แล้ว ครบรอบโบทูลินัมพอดีเลยค่ะ ถ้าริ้วรอยเริ่มกลับมา คุณหมอมีคิวว่างสัปดาห์นี้ เลือกวันที่สะดวกได้เลยนะคะ`),
  CB("B", "ฟิลเลอร์ / ยกกระชับ", `สวัสดีค่ะ {ชื่อ} 😊 ห่างหายไป {ห่าง} แล้ว ถึงเวลาให้คุณหมอประเมินโครงหน้าอีกครั้ง ดูว่าตรงไหนควรเติมหรือดูแลต่อ เลือกวันที่สะดวกได้เลยนะคะ`),
  CB("C", "สกินบูสเตอร์ห่างหาย", `สวัสดีค่ะ {ชื่อ} 😊 ห่างหายไป {ห่าง} แล้ว สกินบูสเตอร์ได้ผลดีเมื่อทำต่อเนื่องเป็นคอร์สนะคะ กลับมาให้คุณหมอดูผิวและวางแผนรอบถัดไปได้เลยค่ะ`),
  { ...set("1111-2611-card", "11.11 สวยครบ 2 จุด 11,111 · ข้อความ + การ์ดกดรับสิทธิ์ (เหลือ X สิทธิ์จริงตอนส่ง)", "1111-2611", 1, "1x1", E11_MSG, "reachable=1"), promo: "1111-2611", liveLeft: true, from: "2026-11-11T00:00:00+07:00", until: "2026-11-11T23:59:59+07:00" },
  { ...set("emlift-2611", "EM Lift เปิดตัว · Early Bird จุดละ 4,500 (ภาพ + ข้อความ + ปุ่มจองคิว)", "emlift-2611", 1, "1x1", EMLIFT_MSG, "reachable=1"), from: "2026-11-15T00:00:00+07:00", until: "2026-11-30T23:59:59+07:00" },
  { ...set("fillercheck-2612-card", "เช็กฟิลเลอร์ก่อนปีใหม่ 8,990/cc · ข้อความ + การ์ดกดรับสิทธิ์ (เหลือ X สิทธิ์จริงตอนส่ง)", "fillercheck-2612", 1, "1x1", FC_MSG, "reachable=1"), promo: "fillercheck-2612", liveLeft: true, from: "2026-11-24T00:00:00+07:00", until: "2026-11-24T17:00:00+07:00" },
  giftSet("11-25", "เปิดแล้ว! ปฏิทินของขวัญ สวยก่อนปีใหม่ (25 พ.ย. – 31 ธ.ค.) เปิดได้วันละ 1 กล่อง"), giftSet("12-01", "กล่องใหญ่ต้อนรับเดือนธันวา"),
  giftSet("12-12", "12.12 กล่องใหญ่"), giftSet("12-21", "กล่องใหญ่กลางเดือน"), giftSet("12-25", "Merry Christmas"), giftSet("12-31", "กล่องสุดท้ายของปี"),
  { ...set("friends-2611", "ชวนเพื่อนมาสวยด้วยกัน · ข้อความ + การ์ด (3 พ.ย. – 15 ธ.ค.)", "friends-2611", 1, "1x1", FRIENDS_MSG, "reachable=1"), invite: true, from: "2026-11-03T00:00:00+07:00", until: "2026-12-15T23:59:59+07:00" },
  { ...set("wallet-boost-2612-card", "New Year Wallet Boost · โบนัส +20% + 10 คนแรกแถมดริป", "wallet-boost-2612", 1, "1x1", WALLET_BOOST_MSG, "reachable=1"), promo: "wallet-boost-2612", liveLeft: true, from: "2026-12-17T00:00:00+07:00", until: "2026-12-31T23:59:59+07:00" },
  { ...set("makeover-2612-r2", "Makeover 79,000 รอบ 2 · ใกล้เต็ม + เคสจริง", "makeover-2612-r2b", 2, "1x1", MAKEOVER_R2_MSG, "reachable=1"), promo: "makeover-2612", liveLeft: true, extras: true, from: "2026-12-13T00:00:00+07:00", until: "2026-12-31T23:59:59+07:00" },
  { ...set("makeover-2612-card", "New Year Makeover 79,000 · 10 สิทธิ์ ถึง 31 ธ.ค.", "makeover-2612", 1, "1x1", MAKEOVER_MSG, "reachable=1"), promo: "makeover-2612", from: "2026-12-12T00:00:00+07:00", until: "2026-12-31T23:59:59+07:00" },
  { ...set("stylage-lips-2612-card", "Stylage Special Lips 9,990 · เปิดตัว · การ์ดกดรับสิทธิ์ (10 สิทธิ์)", "stylage-lips-2612", 1, "1x1", STYLAGE_LIPS_MSG, "reachable=1"), promo: "stylage-lips-2612", from: "2026-11-30T00:00:00+07:00", until: "2026-12-15T23:59:59+07:00" },
  { ...set("sculptra-maint-2611", "Sculptra Maintenance 15,990 · โทนคอรัล (เวอร์ชัน A)", "sculptra-maint-2611", 1, "1x1", SCULPTRA_MAINT_MSG, "treated_cat=%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%95%E0%B8%B8%E0%B9%89%E0%B8%99%E0%B8%84%E0%B8%AD%E0%B8%A5%E0%B8%A5%E0%B8%B2%E0%B9%80%E0%B8%88%E0%B8%99&reachable=1"), segmentLabel: "เคยทำ Sculptra (กระตุ้นคอลลาเจน)", promo: "sculptra-maint-2611", from: "2026-11-30T00:00:00+07:00", until: "2026-11-30T23:59:59+07:00" },
  { ...set("sculptra-maint-2611b", "Sculptra Maintenance 15,990 · โทนชมพูเบอร์รี (สีกล่อง Sculptra · เวอร์ชัน B)", "sculptra-maint-2611b", 1, "1x1", SCULPTRA_MAINT_MSG, "treated_cat=%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%95%E0%B8%B8%E0%B9%89%E0%B8%99%E0%B8%84%E0%B8%AD%E0%B8%A5%E0%B8%A5%E0%B8%B2%E0%B9%80%E0%B8%88%E0%B8%99&reachable=1"), segmentLabel: "เคยทำ Sculptra (กระตุ้นคอลลาเจน)", promo: "sculptra-maint-2611", from: "2026-11-30T00:00:00+07:00", until: "2026-11-30T23:59:59+07:00" },
  { ...set("sculptra-2611-card", "Sculptra 15,990 · ข้อความ + การ์ดกดรับสิทธิ์ (10 สิทธิ์)", "sculptra-2611", 1, "1x1", SCULPTRA_MSG, "reachable=1"), promo: "sculptra-2611", from: "2026-11-01T00:00:00+07:00", until: "2026-11-15T23:59:59+07:00" },
  { ...set("sculptra-2611-r2", "Sculptra รอบ 2 · เหลือ X สิทธิ์ (ใส่ตัวเลขจริงตอนส่ง)", "sculptra-2611", 1, "1x1", SCULPTRA_R2, "reachable=1"), promo: "sculptra-2611", liveLeft: true, from: "2026-11-01T00:00:00+07:00", until: "2026-11-15T23:59:59+07:00" },
  { ...set("haca-2610-1x1", "HArmonyCa Early Bird (ถึง 31 ต.ค. 69) · 1:1", "haca-2610", 1, "1x1", HACA_MSG, "reachable=1"), until: "2026-10-31T23:59:59+07:00" },
  { ...set("haca-2610-4x5", "HArmonyCa Early Bird (ถึง 31 ต.ค. 69) · 4:5", "haca-2610", 1, "4x5", HACA_MSG, "reachable=1"), until: "2026-10-31T23:59:59+07:00" },
  set("vitaran-2610-1x1", "Vitaran ต.ค. 69 · 3 รูป 1:1", "vitaran-2610", 3, "1x1", VITARAN_MSG, "skin=1&reachable=1"),
  set("vitaran-2610-4x5", "Vitaran ต.ค. 69 · 3 รูป 4:5", "vitaran-2610", 3, "4x5", VITARAN_MSG, "skin=1&reachable=1"),
];

/** Sets that can be sent now (a promo's pictures disappear after its deadline). */
export const liveMedia = (now = new Date()) => MEDIA.filter((m) => (!m.from || now >= new Date(m.from)) && (!m.until || now <= new Date(m.until)));
export const mediaSet = (key: string | null | undefined, now = new Date()) => liveMedia(now).find((m) => m.key === key) ?? null;

/** What a campaign stores: a promo marker (sent as text + claim card) or the picture URLs. */
export const mediaImages = (m: MediaSet | null) => (m?.comeback ? [`comeback:${m.comeback}`] : m?.invite ? ["invite:friends"] : m?.promo ? [`promo:${m.promo}${m.liveLeft ? "@left" : ""}`, ...(m.extras ? absImages(m.images.slice(1)) : [])] : absImages(m?.images ?? []));

/** Absolute https URLs (LINE refuses relative or http). Max 4 images so the text still fits in one push (5 objects). */
export function absImages(paths: string[], base = process.env.APP_URL || "") {
  return paths.slice(0, 4).map((p) => (/^https:\/\//.test(p) ? p : `${base.replace(/\/$/, "")}${p}`)).filter((u) => /^https:\/\//.test(u));
}
