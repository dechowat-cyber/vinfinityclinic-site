import { mediaSet, mediaImages } from "./campaignMedia";
import { createBroadcast, createCampaign, filtersFrom } from "./segments";
import { once } from "./jobs";

// Broadcasts the doctor approved to go out automatically at a set time (LINE broadcast to every friend of the OA).
// Each runs at most once (jobs key), only inside its window, so a late or repeated tick never double-sends or sends at night.
// Add an entry only on the doctor's explicit instruction; staff can still send anything else by hand on the segments page.
// segment: true → push only to the set's segment (e.g. existing customers) as a campaign, instead of a broadcast to every friend.
export type ScheduledBroadcast = { id: string; set: string; at: string; until: string; approvedBy: string; segment?: boolean };

export const SCHEDULED_BROADCASTS: ScheduledBroadcast[] = [
  // doctor 25 Nov 2026 00:55: "ตั้งบอร์ดแคสพรุ่งนี้เช้าอัตโนมัติ" — launch of the gift calendar, box 25 Nov (laser) closes 23:59 the same day
  { id: "gift-launch-2611-25", set: "gift-2611-25-card", at: "2026-11-25T10:00:00+07:00", until: "2026-11-25T12:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 25 พ.ย. 00:55)" },
  // doctor 30 Nov 2026 11:47: "บอร์ดวันนี้ 14.00 เลยครับ" — Stylage Special Lips launch
  { id: "stylage-lips-2611-30", set: "stylage-lips-2612-card", at: "2026-11-30T14:00:00+07:00", until: "2026-11-30T15:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 30 พ.ย. 11:47)" },
  // doctor 12 Dec 2026 07:27: "ตั้งส่งบอร์ดแคสต์ Makeover อัตโนมัติ 10:00 วันนี้ ถึงลูกค้าที่ติดต่อได้ทุกคน" — main card only
  { id: "makeover-2612-12", set: "makeover-2612-card", at: "2026-12-12T10:00:00+07:00", until: "2026-12-12T12:00:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 12 ธ.ค. 07:27)" },
  // doctor 17 Dec 2026 13:33: "ตั้งส่งบอร์ดแคสต์ Wallet Boost อัตโนมัติ 17:00 วันนี้ ถึงลูกค้าที่ติดต่อได้ทุกคน"
  { id: "wallet-boost-2612-17", set: "wallet-boost-2612-card", at: "2026-12-17T17:00:00+07:00", until: "2026-12-17T19:00:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 17 ธ.ค. 13:33)" },
  // doctor 20 Dec 2026 12:26: "ยิงเลย" — 20 Dec gift box, doctor in clinic today
  { id: "gift-2612-20-live", set: "gift-2612-20-live", at: "2026-12-20T12:25:00+07:00", until: "2026-12-20T14:00:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 20 ธ.ค. 12:26)" },
  // doctor 21 Dec 2026 14:05: "ตั้งส่งกล่องใหญ่ 21 ธ.ค. อัตโนมัติ วันนี้ ตอนนี้"
  { id: "gift-2612-21-now", set: "gift-2612-21-card", at: "2026-12-21T14:05:00+07:00", until: "2026-12-21T16:00:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 21 ธ.ค. 14:05)" },
  // doctor 21 Dec 2026 16:58: "ยิงบอดแคสตอนนี้เลย" — Re2O launch now (replaces the Wed 23 Dec 19:00 slot)
  { id: "re2o-2612-now", set: "re2o-2612", at: "2026-12-21T16:58:00+07:00", until: "2026-12-21T18:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 21 ธ.ค. 16:58)" },
  // doctor 24 Dec 2026 11:30: "ตั้งส่ง SD คริสต์มาส อัตโนมัติ 11:30 วันนี้"
  { id: "sd-xmas-2612-24", set: "sd-xmas-2612", at: "2026-12-24T11:30:00+07:00", until: "2026-12-24T13:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 24 ธ.ค. 11:30)" },
  // doctor 25 Dec 2026 18:58: "ตั้งส่ง Wish อัตโนมัติ 19.00 วันนี้" — existing customers only (set segment min_visits=1&reachable=1)
  { id: "wish-2612-25", set: "wish-2612", at: "2026-12-25T19:00:00+07:00", until: "2026-12-25T20:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 25 ธ.ค. 18:58)", segment: true },
  // doctor 25 Dec 2026 19:06: "ส่ง Wish ถึงทุกคนตอนนี้" — segment push found 0 reachable, so broadcast to every OA friend
  { id: "wish-2612-25-all", set: "wish-2612", at: "2026-12-25T19:06:00+07:00", until: "2026-12-25T20:30:00+07:00", approvedBy: "นพ.เดโชวัต (แชต 25 ธ.ค. 19:06)" },
];

export async function scheduledBroadcastTick(now = new Date(), list = SCHEDULED_BROADCASTS) {
  const sent: string[] = [];
  for (const s of list) {
    const t = now.getTime();
    if (t < Date.parse(s.at) || t > Date.parse(s.until)) continue;
    const m = mediaSet(s.set, now);
    if (!m) { console.error("[scheduled-broadcast] set not live", s.id, s.set); continue; }
    if (!(await once(`sbc:${s.id}`))) continue; // claimed before sending: never twice, even if two ticks overlap
    try {
      const name = `อัตโนมัติ · ${m.label}`.slice(0, 120);
      let r: { id: number };
      if (s.segment) {
        if (!m.segment) throw new Error("set_has_no_segment");
        const sp = new URLSearchParams(m.segment);
        r = await createCampaign({ name, filters: filtersFrom((k) => sp.get(k), (k) => sp.getAll(k)), message: m.message, withBooking: false, staffId: null, images: mediaImages(m), now });
      } else r = await createBroadcast({ name, message: m.message, withBooking: false, staffId: null, images: mediaImages(m), now });
      console.log("[scheduled-broadcast] sent", s.id, r.id);
      sent.push(s.id);
    } catch (e) { console.error("[scheduled-broadcast] failed", s.id, e); }
  }
  return sent;
}
