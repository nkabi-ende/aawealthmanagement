import { test } from "node:test";
import assert from "node:assert/strict";
import { IntakeInbox } from "../workers/zoho-intake/index.ts";
import { getCoverQuestions } from "../src/lib/intake.ts";
const data = {
  cover: "Life cover",
  answers: Object.fromEntries(getCoverQuestions("Life cover").map((q) => [q.key, q.options[0]])),
  name: "Test",
  phone: "+27821234567",
  email: "",
  province: "KwaZulu-Natal",
  preference: "WhatsApp",
  contactTime: "Any business-hour time",
  consent: true,
};
function setup(env = {}) {
  const values = new Map<string, any>();
  let alarm = 0;
  const storage = {
    get: async (k: string) => values.get(k),
    put: async (k: string, v: any) => {
      values.set(k, structuredClone(v));
    },
    list: async () => new Map(values),
    delete: async (k: string) => values.delete(k),
    setAlarm: async (n: number) => {
      alarm = n;
    },
  };
  const inbox = new IntakeInbox({ storage, waitUntil: () => {} }, env as any);
  const send = (reference: string, d = data) =>
    inbox.fetch(
      new Request("https://internal/intake", {
        method: "POST",
        body: JSON.stringify({ data: d, reference }),
      }),
    );
  return {
    inbox, values,
    send,
    get alarm() {
      return alarm;
    },
  };
}
test("receipt follows persistent storage; retry reuses job; changed payload is rejected", async () => {
  const s = setup();
  assert.equal((await s.send("AA-one")).status, 202);
  assert.equal(s.values.size, 1);
  assert.ok(s.alarm > Date.now());
  await s.send("AA-one");
  assert.equal(s.values.size, 1);
  assert.equal((await s.send("AA-one", { ...data, name: "Changed" })).status, 409);
});
test("per-phone limit caps new jobs while allowing idempotent retries", async () => {
  const s = setup();
  for (let i = 0; i < 5; i++) assert.equal((await s.send("AA-" + i)).status, 202);
  assert.equal((await s.send("AA-6")).status, 429);
  assert.equal((await s.send("AA-0")).status, 202);
});
test("email retries separately from CRM and sends once per distinct receipt", async () => {
  const sent: any[] = [];
  let fail = true;
  const s = setup({ EMAIL: { async send(message: any) {
    if (fail) throw new Error("temporary");
    sent.push(message);
    return { messageId: "accepted" };
  } } });
  await s.send("AA-one");
  s.values.get("job:AA-one").state = "saved";
  await s.inbox.alarm();
  assert.equal(sent.length, 0);
  const delay = s.alarm - Date.now();
  assert.ok(delay > 8000 && delay <= 10000);
  fail = false;
  await s.inbox.alarm();
  assert.equal(sent.length, 0);
  s.values.get("job:AA-one").mailDue = Date.now() - 1;
  await s.inbox.alarm();
  await s.send("AA-one");
  await s.send("AA-two");
  s.values.get("job:AA-two").state = "review";
  await s.inbox.alarm();
  await s.inbox.alarm();
  assert.equal(sent.length, 2);
  assert.equal(sent[0].to, "enquiries@aawealthmanagement.co.za");
  assert.ok(sent[0].text.includes(data.phone));
  assert.match(sent[1].subject, /AA-two/);
});
test("CRM failure retries quickly without sending a second email", async (t) => {
  let sent = 0;
  const s = setup({ EMAIL: { async send() {
    sent++;
    return { messageId: "accepted" };
  } } });
  const network = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 503 }));
  await s.send("AA-transient");
  await s.inbox.alarm();
  const job = s.values.get("job:AA-transient");
  assert.equal(job.state, "queued");
  assert.equal(job.crmDue, s.alarm);
  assert.ok(s.alarm - Date.now() <= 10000);
  await s.inbox.alarm();
  assert.equal(network.mock.callCount(), 1);
  job.crmDue = Date.now() - 1;
  await s.inbox.alarm();
  assert.equal(network.mock.callCount(), 2);
  assert.equal(sent, 1);
});
