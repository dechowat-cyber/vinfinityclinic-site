// Thai amount in words for receipts: 12500 → "หนึ่งหมื่นสองพันห้าร้อยบาทถ้วน", 2908.5 → "สองพันเก้าร้อยแปดบาทห้าสิบสตางค์"
const DIGIT = ["", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
const PLACE = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

function under1m(n: number): string {
  const s = String(n);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]), pos = s.length - i - 1;
    if (d === 0) continue;
    if (pos === 1 && d === 1) out += "สิบ";
    else if (pos === 1 && d === 2) out += "ยี่สิบ";
    else if (pos === 0 && d === 1 && s.length > 1) out += "เอ็ด";
    else out += DIGIT[d] + PLACE[pos];
  }
  return out;
}

function words(n: number): string {
  if (n === 0) return "ศูนย์";
  let out = "";
  const millions = Math.floor(n / 1_000_000), rest = n % 1_000_000;
  if (millions) out += words(millions) + "ล้าน";
  if (rest) out += millions && rest < 10 && rest % 10 === 1 ? "เอ็ด" : under1m(rest);
  return out;
}

export function bahtText(amount: number): string {
  const satang = Math.round(Math.abs(amount) * 100);
  const b = Math.floor(satang / 100), st = satang % 100;
  const neg = amount < 0 ? "ลบ" : "";
  if (st === 0) return `${neg}${words(b)}บาทถ้วน`;
  return `${neg}${b ? words(b) + "บาท" : ""}${words(st)}สตางค์`;
}
