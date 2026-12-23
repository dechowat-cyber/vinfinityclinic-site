"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "./session";
import { createBatch, GIFT_TIERS } from "./giftCards";
import { q } from "./db";

export async function createGiftBatch(fd: FormData) {
  const me = await requireStaff(["BM", "FD", "CS", "MK"]);
  const tier = GIFT_TIERS.find((t) => t.key === String(fd.get("tier") || ""));
  const qty = Number(fd.get("qty") || 1); // number of packs
  const count = tier ? tier.count * qty : Number(fd.get("count"));
  const amount = tier ? tier.each : Number(fd.get("amount"));
  const id = await createBatch({
    buyer: String(fd.get("buyer") || ""), tier: tier?.name ?? "กำหนดเอง", count, amount,
    paid: tier ? tier.pay * qty : Number(fd.get("paid")) || null, note: String(fd.get("note") || ""), staffId: me.id,
  });
  revalidatePath("/staff/gift-cards");
  redirect(`/staff/gift-cards/${id}`);
}

export async function voidGiftCard(fd: FormData) {
  await requireStaff(["BM"]);
  const code = String(fd.get("code") || "");
  await q("update gift_cards set voided_at = now() where code = $1 and redeemed_at is null", [code]);
  revalidatePath(`/staff/gift-cards/${fd.get("batch")}`);
}
