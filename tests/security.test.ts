import test from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../src/lib/rate-limit";
import { assertSafePublicUrl, isPrivateIp } from "../src/lib/ssrf";
import { validateEntityByType } from "../src/lib/validators";

test("isPrivateIp identifies private IPv4 ranges and loopback", () => {
  assert.equal(isPrivateIp("127.0.0.1"), true);
  assert.equal(isPrivateIp("10.0.0.5"), true);
  assert.equal(isPrivateIp("172.16.0.1"), true);
  assert.equal(isPrivateIp("172.31.255.255"), true);
  assert.equal(isPrivateIp("192.168.1.10"), true);
  assert.equal(isPrivateIp("169.254.169.254"), true);
  assert.equal(isPrivateIp("100.64.0.1"), true);
  assert.equal(isPrivateIp("0.0.0.0"), true);
});

test("isPrivateIp identifies private IPv6 ranges and mapped IPv4", () => {
  assert.equal(isPrivateIp("::1"), true);
  assert.equal(isPrivateIp("::"), true);
  assert.equal(isPrivateIp("fe80::1"), true);
  assert.equal(isPrivateIp("fc00::1234"), true);
  assert.equal(isPrivateIp("fd12:3456:789a::1"), true);
  assert.equal(isPrivateIp("::ffff:127.0.0.1"), true);
  assert.equal(isPrivateIp("::ffff:169.254.169.254"), true);
});

test("isPrivateIp allows public IPs and fails closed on invalid strings", () => {
  assert.equal(isPrivateIp("8.8.8.8"), false);
  assert.equal(isPrivateIp("1.1.1.1"), false);
  assert.equal(isPrivateIp("172.32.0.1"), false);
  assert.equal(isPrivateIp("2606:4700:4700::1111"), false);
  assert.equal(isPrivateIp("not-an-ip"), true);
});

test("assertSafePublicUrl blocks localhost and internal domains", async () => {
  await assert.rejects(
    assertSafePublicUrl("http://localhost:3000/secret"),
    /Local or internal/i
  );
  await assert.rejects(
    assertSafePublicUrl("https://intranet.corp.local/api"),
    /Local or internal/i
  );
  await assert.rejects(
    assertSafePublicUrl("https://metadata.internal/token"),
    /Local or internal/i
  );
});

test("assertSafePublicUrl blocks private and cloud metadata IP URLs", async () => {
  await assert.rejects(
    assertSafePublicUrl("http://127.0.0.1:8080/health"),
    /Private IP/i
  );
  await assert.rejects(
    assertSafePublicUrl("http://169.254.169.254/latest/meta-data/"),
    /Private IP/i
  );
  await assert.rejects(
    assertSafePublicUrl("http://192.168.1.1/"),
    /Private IP/i
  );
});

test("assertSafePublicUrl rejects non-http schemes and invalid URLs", async () => {
  await assert.rejects(
    assertSafePublicUrl("ftp://files.example.com/offer.pdf"),
    /Only http:\/\/ and https:\/\//i
  );
  await assert.rejects(
    assertSafePublicUrl("file:///etc/passwd"),
    /Only http:\/\/ and https:\/\//i
  );
  await assert.rejects(assertSafePublicUrl("not a url"), /Invalid URL/i);
});

test("assertSafePublicUrl allows valid public HTTPS numeric endpoints", async () => {
  const safe = await assertSafePublicUrl("https://1.1.1.1/careers");
  assert.equal(safe.hostname, "1.1.1.1");
  assert.equal(safe.protocol, "https:");
});

test("checkRateLimit enforces sliding window quotas and isolates keys", async () => {
  const uniqueA = `test-bucket-a-${Date.now()}`;
  const uniqueB = `test-bucket-b-${Date.now()}`;

  const first = checkRateLimit(uniqueA, 2, 120);
  const second = checkRateLimit(uniqueA, 2, 120);
  const third = checkRateLimit(uniqueA, 2, 120);
  const other = checkRateLimit(uniqueB, 2, 120);

  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
  assert.ok(third.retryAfterSeconds >= 1);
  assert.equal(other.allowed, true);

  await new Promise((resolve) => setTimeout(resolve, 150));
  const afterWindow = checkRateLimit(uniqueA, 2, 120);
  assert.equal(afterWindow.allowed, true);
});

test("validateEntityByType enforces strict formats for threat indicators", () => {
  assert.equal(validateEntityByType("EMAIL", "hr.scam@gmail.com"), null);
  assert.ok(validateEntityByType("EMAIL", "not-an-email"));

  assert.equal(validateEntityByType("UPI", "fraud.desk@okicici"), null);
  assert.ok(validateEntityByType("UPI", "9876543210"));

  assert.equal(validateEntityByType("DOMAIN", "https://tcs-careers.xyz/apply"), null);
  assert.ok(validateEntityByType("DOMAIN", "hr@tcs-careers.xyz"));

  assert.equal(validateEntityByType("PHONE", "+91-9876543210"), null);
  assert.ok(validateEntityByType("PHONE", "12345"));

  assert.equal(validateEntityByType("TELEGRAM", "@hr_instant_jobs"), null);
  assert.ok(validateEntityByType("TELEGRAM", "bad handle with spaces"));
});
