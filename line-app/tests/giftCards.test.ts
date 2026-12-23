import { test } from "node:test";
import assert from "node:assert/strict";
import { upsertClientByLine } from "../lib/crm";
import { balance } from "../lib/wallet";
import { createBatch, cardsOf, redeem, redeemUrl, batches } from "../lib/giftCards";
import { q } from "../lib/db";

test("gift cards: batch, one redemption per code, wrong/used/void/expired codes", async () => {
  const a = await upsertClientByLine("U-gift-a", { displayName: "A" });
  const b = await upsertClientByLine("U-gift-b", { displayName: "B" });
  const id = await createBatch({ buyer: "บริษัท ทดสอบ", tier: "Prestige 5", count: 5, amount: 11_000, paid: 50_000, staffId: null });
  const cards = await cardsOf(id);
  assert.equal(cards.length, 5);
  assert.equal(new Set(cards.map((c) => c.code)).size, 5);
  assert.match(cards[0].code, /^VG-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.match(redeemUrl(cards[0].code), /^https:\/\/line\.me\/R\/oaMessage\//);

  const before = await balance(a.id);
  const r1 = await redeem(`เปิดใช้บัตรของขวัญ ${cards[0].code.toLowerCase()}`, a.id);
  assert.deepEqual(r1, { ok: true, amount: 11_000, code: cards[0].code });
  assert.equal(await balance(a.id), before + 11_000);
  assert.deepEqual(await redeem(cards[0].code, a.id), { ok: false, reason: "used_by_you" });
  assert.deepEqual(await redeem(cards[0].code, b.id), { ok: false, reason: "used" });
  assert.equal(await balance(a.id), before + 11_000);
  assert.deepEqual(await redeem("VG-ZZZZ-ZZZZ", b.id), { ok: false, reason: "not_found" });

  // two people racing for the same code: only one wins
  const both = await Promise.all([redeem(cards[1].code, a.id), redeem(cards[1].code, b.id)]);
  assert.equal(both.filter((r) => r.ok).length, 1);

  await q("update gift_cards set voided_at = now() where code = $1", [cards[2].code]);
  assert.deepEqual(await redeem(cards[2].code, b.id), { ok: false, reason: "void" });
  await q("update gift_cards set expires_at = now() - interval '1 day' where code = $1", [cards[3].code]);
  assert.deepEqual(await redeem(cards[3].code, b.id), { ok: false, reason: "expired" });

  const row = (await batches()).find((x) => Number(x.id) === id)!;
  assert.equal(row.redeemed, 2);
});
