import { bahtText } from "@/lib/bahtText";

export const CLINIC = {
  nameTh: "วินฟินิตี้ คลินิกเวชกรรม",
  nameEn: "Vinfinity Clinic",
  address: "106/27-28 อาคารธนารักษ์ ต.หมากแข้ง อ.เมือง จ.อุดรธานี 41000", // keep identical to the website NAP (build.py)
  licence: "41101001567",
  line: "@vinfinityclinic",
  web: "vinfinityclinic.com",
};

export type ReceiptData = {
  receiptNo: string;
  date: string; // already formatted Thai date
  time: string;
  clientName: string;
  clientPhone?: string | null;
  clientId?: number | null;
  discount?: { label: string; amount: number } | null;
  gifts?: string[];
  lines: { title: string; detail?: string | null; amount?: number | null }[];
  amount: number;
  method: string;
  staffName?: string | null;
  phone: string;
  voided?: { date: string; reason: string } | null;
};

const fmt = (n: number) => Number(n).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Printable receipt in CI v2 (Royal Blue & Silver). A4 portrait, also fits a phone screen. Not a tax invoice. */
export function ReceiptDoc({ r }: { r: ReceiptData }) {
  return (
    <article className="rc">
      {r.voided && <div className="rc-void">ยกเลิกแล้ว · VOID</div>}
      <header className="rc-head">
        <img className="rc-logo" src="/logo-h.svg" alt="Vinfinity Clinic" />
        <div className="rc-title">
          <div className="rc-eyebrow">RECEIPT</div>
          <div className="rc-h">ใบรับเงิน</div>
        </div>
      </header>
      <div className="rc-meta">
        <div><span>เลขที่ <i>· No.</i></span><b>{r.receiptNo}</b></div>
        <div><span>วันที่ <i>· Date</i></span><b>{r.date}</b></div>
        <div><span>เวลา <i>· Time</i></span><b>{r.time}</b></div>
      </div>

      <section className="rc-parties">
        <div>
          <div className="rc-label">ได้รับเงินจาก <i>· Received from</i></div>
          <div className="rc-name">{r.clientName}</div>
          <small>{[r.clientId ? `รหัสลูกค้า ${String(r.clientId).padStart(5, "0")}` : "", r.clientPhone ? `โทร ${r.clientPhone}` : ""].filter(Boolean).join(" · ")}</small>
        </div>
        <div>
          <div className="rc-label">ออกโดย <i>· Issued by</i></div>
          <div className="rc-name">{CLINIC.nameTh}</div>
          <small>{CLINIC.address}<br />โทร {r.phone} · ใบอนุญาตสถานพยาบาลเลขที่ {CLINIC.licence}</small>
        </div>
      </section>

      <table className="rc-t">
        <thead><tr><th style={{ width: 36 }}>#</th><th>รายการ <i>· Description</i></th><th className="num">จำนวนเงิน <i>(THB)</i></th></tr></thead>
        <tbody>
          {r.lines.map((l, i) => (
            <tr key={i}>
              <td className="muted">{i + 1}</td>
              <td>{l.title}{l.detail ? <small>{l.detail}</small> : null}</td>
              <td className="num">{l.amount != null ? fmt(l.amount) : ""}</td>
            </tr>
          ))}
          {r.gifts?.map((g, i) => (
            <tr key={`g${i}`} className="rc-gift">
              <td className="muted">{r.lines.length + i + 1}</td>
              <td>{g}<small>ของแถม</small></td>
              <td className="num">ฟรี</td>
            </tr>
          ))}
        </tbody>
        {r.discount ? (
          <tfoot>
            <tr><td /><td className="rc-sub">รวมราคาโปรแกรม</td><td className="num">{fmt(r.amount + r.discount.amount)}</td></tr>
            <tr><td /><td className="rc-sub">{r.discount.label}</td><td className="num rc-disc">−{fmt(r.discount.amount)}</td></tr>
          </tfoot>
        ) : null}
      </table>

      <section className="rc-total">
        <div className="rc-words"><span>จำนวนเงิน (ตัวอักษร)</span><b>({bahtText(r.amount)})</b></div>
        <div className="rc-sum"><span>รวมทั้งสิ้น <i>· TOTAL</i></span><b>{fmt(r.amount)}</b><small>THB</small></div>
      </section>

      <section className="rc-foot">
        <div className="rc-pay">
          <div><span>ชำระโดย</span><b>{r.method}</b></div>
          <div><span>ผู้รับเงิน</span><b>{r.staffName || "-"}</b></div>
        </div>
        <div className="rc-sign">
          <div className="rc-line" />
          <small>ลงชื่อผู้รับเงิน · Authorized signature</small>
        </div>
      </section>

      {r.voided && <p className="rc-voidnote">ยกเลิกเมื่อ {r.voided.date} · เหตุผล: {r.voided.reason}</p>}

      <footer className="rc-bottom">
        <div className="rc-tag">INFINITE BEAUTY, PRECISELY</div>
        <div>LINE {CLINIC.line} · {CLINIC.web}</div>
        <div className="rc-fine">เอกสารนี้เป็นใบรับเงินของคลินิก ไม่ใช่ใบกำกับภาษี · ขอบคุณที่ไว้วางใจ Vinfinity Clinic</div>
      </footer>
    </article>
  );
}
