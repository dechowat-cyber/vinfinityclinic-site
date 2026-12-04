import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { METHODS } from "@/lib/payments";
import { thaiDate, thaiTime } from "@/lib/time";
import { PrintButton } from "./print";
import { ReceiptDoc } from "./ReceiptDoc";
import "./receipt.css";

export const dynamic = "force-dynamic";

/** Printable receipt for the clinic's own records. Not a tax invoice. */
export default async function Receipt({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ void?: string }> }) {
  const { void: voidErr } = await searchParams;
  await requireStaff();
  const id = Number((await params).id);
  const p = await one(`select p.*, c.name, c.display_name, c.phone, s.name as staff_name, pl.items, pl.total as plan_total, pl.goal
    from payments p join clients c on c.id = p.client_id left join staff s on s.id = p.received_by left join plans pl on pl.id = p.plan_id where p.id = $1`, [id]);
  if (!p) notFound();
  const s = await getSettings();
  const at = new Date(p.created_at);
  const items = (p.items as { name: string; qty: number; unit: string }[] | null) ?? [];
  return (
    <>
      <div className="row noprint" style={{ justifyContent: "space-between" }}>
        <a className="btn ghost small" href={`/staff/clients/${p.client_id}#payments`}>← กลับหน้าลูกค้า</a>
        <PrintButton />
      </div>
      <ReceiptDoc r={{
        receiptNo: p.receipt_no, date: thaiDate(at), time: thaiTime(at),
        clientName: p.name || p.display_name || "-", clientPhone: p.phone, clientId: Number(p.client_id),
        lines: [{
          title: p.plan_id ? `ชำระตามแผนการรักษา #${p.plan_id}` : "ค่าบริการทางการแพทย์",
          detail: [items.length ? items.map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join(", ") : "", p.note || ""].filter(Boolean).join(" · ") || null,
          amount: Number(p.amount),
        }],
        amount: Number(p.amount), method: METHODS[p.method] ?? p.method, staffName: p.staff_name, phone: s.phone,
        voided: p.voided_at ? { date: thaiDate(new Date(p.voided_at)), reason: p.void_reason } : null,
      }} />
      {voidErr && !p.voided_at && <p className="err noprint">ยกเลิกไม่ได้: {voidErr === "wallet_used" ? "ลูกค้าใช้เครดิตจาก Wallet นี้ไปแล้ว ต้องปรับยอดกับผู้จัดการก่อน" : voidErr === "reason" ? "ต้องใส่เหตุผล" : voidErr}</p>}
    </>
  );
}
