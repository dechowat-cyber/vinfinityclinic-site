import { test } from "node:test";
import assert from "node:assert/strict";
import { bahtText } from "../lib/bahtText";

test("baht text", () => {
  assert.equal(bahtText(0), "ศูนย์บาทถ้วน");
  assert.equal(bahtText(1), "หนึ่งบาทถ้วน");
  assert.equal(bahtText(11), "สิบเอ็ดบาทถ้วน");
  assert.equal(bahtText(21), "ยี่สิบเอ็ดบาทถ้วน");
  assert.equal(bahtText(101), "หนึ่งร้อยเอ็ดบาทถ้วน");
  assert.equal(bahtText(2908), "สองพันเก้าร้อยแปดบาทถ้วน");
  assert.equal(bahtText(8990), "แปดพันเก้าร้อยเก้าสิบบาทถ้วน");
  assert.equal(bahtText(24000), "สองหมื่นสี่พันบาทถ้วน");
  assert.equal(bahtText(155033), "หนึ่งแสนห้าหมื่นห้าพันสามสิบสามบาทถ้วน");
  assert.equal(bahtText(1000001), "หนึ่งล้านเอ็ดบาทถ้วน");
  assert.equal(bahtText(2500000), "สองล้านห้าแสนบาทถ้วน");
  assert.equal(bahtText(2908.5), "สองพันเก้าร้อยแปดบาทห้าสิบสตางค์");
  assert.equal(bahtText(0.25), "ยี่สิบห้าสตางค์");
});
