import Link from "next/link";
import { requireStaff } from "@/lib/session";
import { batches, GIFT_TIERS, GIFT_VALID_MONTHS } from "@/lib/giftCards";
import { createGiftBatch } from "@/lib/giftActions";

export const dynamic = "force-dynamic";
const baht = (n: number) => Math.round(n).toLocaleString("th-TH");

export default async function GiftCards() {
  await requireStaff(["BM", "FD", "CS", "MK"]);
  const rows = await batches();
  return (
    <>
      <div><div className="eyebrow">PRESTIGE GIFT WALLET</div><h1>บัตรของขวัญองค์กร</h1></div>
      <p className="muted" style={{ margin: 0 }}>
        ผู้บริหารซื้อเป็นชุดให้พนักงาน · ทุกใบมีรหัส/QR ของตัวเอง สแกนแล้วเครดิตเข้า Wallet ของผู้รับทันที (ใช้ได้ {GIFT_VALID_MONTHS} เดือน, ใช้ได้ครั้งเดียว)
        · ผู้ซื้อเห็นแค่จำนวนใบที่เปิดใช้ ไม่เห็นว่าใครทำอะไร · <b>รับเงินจากผู้ซื้อที่หน้าการเงินตามปกติก่อน แล้วค่อยออกบัตร</b>
      </p>
      <form action={createGiftBatch} className="card" style={{ display: "grid", gap: 10, maxWidth: 640 }}>
        <b>ออกบัตรชุดใหม่</b>
        <label>ชื่อผู้ซื้อ / บริษัท (แสดงบนบัตรว่า “จาก…”)<input name="buyer" required maxLength={120} placeholder="เช่น คุณสมชาย · บริษัท ABC" /></label>
        <label>แพ็ก
          <select name="tier" defaultValue="prestige10">
            {GIFT_TIERS.map((t) => <option key={t.key} value={t.key}>{t.name} · จ่าย {baht(t.pay)} ได้ {t.count} ใบ ใบละ {baht(t.each)} · {t.perk}</option>)}
            <option value="">กำหนดเอง</option>
          </select></label>
        <label>จำนวนแพ็ก<input name="qty" type="number" min={1} max={20} defaultValue={1} /></label>
        <details><summary className="muted">กำหนดเอง (เมื่อเลือก “กำหนดเอง”)</summary>
          <label>จำนวนใบ<input name="count" type="number" min={1} max={200} /></label>
          <label>มูลค่าต่อใบ (บาท)<input name="amount" type="number" min={1000} max={500000} /></label>
          <label>ยอดที่ผู้ซื้อจ่าย (บาท)<input name="paid" type="number" min={0} /></label>
        </details>
        <label>หมายเหตุ (เลขใบเสร็จ ฯลฯ)<input name="note" maxLength={500} /></label>
        <button className="btn">ออกบัตร</button>
      </form>
      <table className="t">
        <thead><tr><th>#</th><th>ผู้ซื้อ</th><th>แพ็ก</th><th>บัตร</th><th>เปิดใช้แล้ว</th><th>ยอดจ่าย</th><th>หมดอายุ</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}>
            <td><Link href={`/staff/gift-cards/${r.id}`}>#{r.id}</Link></td><td><b>{r.buyer}</b>{r.note ? <><br /><small className="muted">{r.note}</small></> : null}</td>
            <td>{r.tier}</td><td>{r.count} × {baht(r.amount)}</td><td>{r.redeemed}/{r.count}</td>
            <td>{r.paid ? baht(r.paid) : "-"}</td><td>{r.expires_at ? new Date(r.expires_at).toLocaleDateString("th-TH") : "-"}</td>
          </tr>))}</tbody>
      </table>
    </>
  );
}
