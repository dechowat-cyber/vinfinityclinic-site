import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/session";
import { one } from "@/lib/db";
import { cardsOf, redeemUrl } from "@/lib/giftCards";
import { voidGiftCard } from "@/lib/giftActions";

export const dynamic = "force-dynamic";
const baht = (n: number) => Math.round(n).toLocaleString("th-TH");

/** One digital card per code: staff screenshot or print each and send it to the buyer. */
export default async function GiftBatch({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff(["BM", "FD", "CS", "MK"]);
  const id = Number((await params).id);
  const b = await one("select id, buyer, tier, count, amount::float amount from gift_batches where id = $1", [id]);
  if (!b) notFound();
  const cards = await Promise.all((await cardsOf(id)).map(async (c) => ({ ...c, qr: await QRCode.toDataURL(redeemUrl(c.code), { margin: 1, width: 220, color: { dark: "#0B142E", light: "#FFFFFF" } }) })));
  const used = cards.filter((c) => c.redeemed_at).length;
  return (
    <>
      <div><div className="eyebrow">PRESTIGE GIFT WALLET · ชุด #{b.id}</div><h1>{b.buyer}</h1></div>
      <p className="muted" style={{ margin: 0 }}>{b.tier} · {b.count} ใบ × {baht(b.amount)} บาท · เปิดใช้แล้ว {used}/{cards.length} · ส่งรูปการ์ดแต่ละใบให้ผู้ซื้อแจกพนักงาน (คนละใบ)</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
        {cards.map((c) => (
          <div key={c.code} style={{ borderRadius: 18, padding: 20, color: "#fff", background: "linear-gradient(135deg,#0B142E,#1A326B 60%,#3A5496)", position: "relative", opacity: c.redeemed_at || c.voided_at ? 0.45 : 1 }}>
            <div style={{ fontSize: 11, letterSpacing: ".3em", color: "#E9C878" }}>VINFINITY · PRESTIGE GIFT</div>
            <div style={{ fontSize: 34, fontWeight: 700, marginTop: 8, color: "#F6E3B0" }}>{baht(c.amount)} <small style={{ fontSize: 15, color: "#D5DDEE" }}>บาท</small></div>
            <div style={{ fontSize: 13, color: "#D5DDEE" }}>จาก {b.buyer}</div>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 14 }}>
              <img src={c.qr} width={110} height={110} alt={c.code} style={{ borderRadius: 8 }} />
              <div style={{ fontSize: 12, lineHeight: 1.5, color: "#E6EBF5" }}>สแกนเพื่อเปิดใช้ใน LINE<br />หรือพิมพ์ในแชท @vinfinityclinic<br /><b style={{ fontSize: 16, color: "#fff", letterSpacing: ".06em" }}>{c.code}</b><br />ใช้ได้ถึง {new Date(c.expires_at).toLocaleDateString("th-TH")}</div>
            </div>
            {c.redeemed_at ? <div style={{ marginTop: 8, fontSize: 12 }}>✓ เปิดใช้แล้ว {new Date(c.redeemed_at).toLocaleDateString("th-TH")}</div> : null}
            {c.voided_at ? <div style={{ marginTop: 8, fontSize: 12 }}>ยกเลิกแล้ว</div> : null}
            {me.role === "BM" && !c.redeemed_at && !c.voided_at ? (
              <form action={voidGiftCard} style={{ position: "absolute", right: 14, top: 12 }}>
                <input type="hidden" name="code" value={c.code} /><input type="hidden" name="batch" value={b.id} />
                <button style={{ fontSize: 11, background: "transparent", color: "#AEB9D3", border: "1px solid #AEB9D3", borderRadius: 99, padding: "2px 8px" }}>ยกเลิก</button>
              </form>) : null}
          </div>))}
      </div>
    </>
  );
}
