import { cleanIntake, deliverToZoho, ReviewRequired, type ZohoConfig } from "./zoho.ts";
import { formatIntakeMessage, type IntakeData } from "../../src/lib/intake.ts";
// Minimal platform contracts keep this separately deployed Worker independent of the website build.
type Storage = {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  list<T>(opts: { prefix: string }): Promise<Map<string, T>>;
  delete(key: string): Promise<boolean>;
  setAlarm(time: number): Promise<void>;
};
type State = { storage: Storage; waitUntil(p: Promise<unknown>): void };
type Env = ZohoConfig & {
  EMAIL: { send(message: { from: string; to: string; subject: string; text: string }): Promise<{ messageId: string }> };
  ENABLED: string;
  TURNSTILE_SECRET: string;
  INTAKE: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
};
type Job = {
  data: IntakeData;
  reference: string;
  receivedAt: string;
  attempts: number;
  state: "queued" | "saved" | "review";
  mailDue?: number;
  crmDue?: number;
  mailAttempts?: number;
  mailed?: boolean;
  completedAt?: number;
};
// Recover quickly from transient outages, then keep the original five-minute cadence.
const retryAt = (attempt: number) =>
  Date.now() + ([10, 30, 60, 120][attempt - 1] ?? 300) * 1000;
const maxAttempts = 16;
const origins = ["https://aawealthmanagement.co.za", "https://www.aawealthmanagement.co.za"];
const json = (data: unknown, status = 200, origin?: string) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    },
  });
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin") || "";
    if (!origins.includes(origin)) return json({ error: "Origin not allowed" }, 403);
    if (request.method === "OPTIONS")
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST",
          "Access-Control-Allow-Headers": "Content-Type",
          Vary: "Origin",
        },
      });
    if (request.method !== "POST" || new URL(request.url).pathname !== "/api/intake")
      return json({ error: "Not found" }, 404, origin);
    if (
      env.ENABLED !== "true" ||
      !env.ZOHO_CLIENT_ID ||
      !env.ZOHO_CLIENT_SECRET ||
      !env.ZOHO_REFRESH_TOKEN ||
      !env.TURNSTILE_SECRET
    )
      return json({ error: "Online submission unavailable. Please use WhatsApp." }, 503, origin);
    // Enforce an actual stream limit, including requests with no Content-Length.
    const reader = request.body?.getReader();
    let size = 0;
    const chunks: Uint8Array[] = [];
    if (!reader) return json({ error: "Missing enquiry" }, 400, origin);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 12000) {
        await reader.cancel();
        return json({ error: "Enquiry too large" }, 413, origin);
      }
      chunks.push(value);
    }
    let body: Record<string, unknown>;
    let data: IntakeData;
    try {
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const c of chunks) {
        bytes.set(c, offset);
        offset += c.length;
      }
      body = JSON.parse(new TextDecoder().decode(bytes));
      data = cleanIntake(body.data);
    } catch {
      return json({ error: "Please check your enquiry details." }, 400, origin);
    }
    if (
      typeof body.reference !== "string" ||
      !/^AA-[0-9a-f-]{36}$/.test(body.reference) ||
      typeof body.turnstileToken !== "string" ||
      body.turnstileToken.length === 0 ||
      body.turnstileToken.length > 2048
    )
      return json({ error: "Invalid submission" }, 400, origin);
    let verification: { success?: boolean; hostname?: string; action?: string };
    try {
      const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET,
          response: body.turnstileToken,
          remoteip: request.headers.get("CF-Connecting-IP") || "",
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!check.ok) throw new Error("Verification service failed");
      verification = await check.json();
    } catch {
      return json({ error: "Verification unavailable. Please retry." }, 503, origin);
    }
    if (
      verification.success !== true ||
      !["aawealthmanagement.co.za", "www.aawealthmanagement.co.za"].includes(
        verification.hostname || "",
      ) ||
      verification.action !== "intake"
    )
      return json({ error: "Please complete verification again." }, 400, origin);
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data.phone));
    const key = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      const stub = env.INTAKE.get(env.INTAKE.idFromName(key));
      const result = await stub.fetch(
        new Request("https://internal/intake", {
          method: "POST",
          body: JSON.stringify({ data, reference: body.reference }),
        }),
      );
      return json(await result.json(), result.status, origin);
    } catch {
      return json(
        {
          error:
            "We could not confirm receipt. Please retry with the same enquiry or use WhatsApp.",
        },
        503,
        origin,
      );
    }
  },
};
export class IntakeInbox {
  private chain: Promise<unknown> = Promise.resolve();
  constructor(
    private ctx: State,
    private env: Env,
  ) {}
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(fn, fn);
    this.chain = next.catch(() => {});
    return next;
  }
  async fetch(request: Request): Promise<Response> {
    return this.exclusive(async () => {
      const { data, reference } = (await request.json()) as { data: IntakeData; reference: string };
      const key = "job:" + reference;
      const existing = await this.ctx.storage.get<Job>(key);
      if (existing) {
        if (JSON.stringify(existing.data) !== JSON.stringify(data))
          return json({ error: "Reference already used for another enquiry" }, 409);
        return json({ reference, state: existing.state }, existing.state === "saved" ? 200 : 202);
      }
      const jobs = await this.ctx.storage.list<Job>({ prefix: "job:" });
      if (
        [...jobs.values()].filter((j) => Date.now() - Date.parse(j.receivedAt) < 86400000).length >=
        5
      )
        return json(
          { error: "Please contact AA Wealth directly for further enquiries today." },
          429,
        );
      // Alarm first: a crash before writing the job only causes a harmless empty wake-up.
      await this.ctx.storage.setAlarm(Date.now() + 1000);
      await this.ctx.storage.put(key, {
        data,
        reference,
        receivedAt: new Date().toISOString(),
        attempts: 0,
        mailAttempts: 0,
        state: "queued",
      } satisfies Job);
      return json({ reference, state: "queued" }, 202);
    });
  }
  async alarm(): Promise<void> {
    return this.exclusive(async () => {
      let nextAlarm = Date.now() + 86400000;
      const schedule = (time: number) => { nextAlarm = Math.min(nextAlarm, time); };
      for (const [key, job] of await this.ctx.storage.list<Job>({ prefix: "job:" })) {
        // Only new receipts have mailAttempts. Never replay historical enquiries.
        if (!job.mailed && job.mailAttempts !== undefined && job.mailAttempts < maxAttempts &&
            job.mailDue && job.mailDue > Date.now()) {
          schedule(job.mailDue);
        } else if (!job.mailed && job.mailAttempts !== undefined && job.mailAttempts < maxAttempts) {
          job.mailAttempts++;
          try {
            const result = await this.env.EMAIL.send({
              from: "notifications@alerts.aawealthmanagement.co.za",
              to: "enquiries@aawealthmanagement.co.za",
              subject: "New website enquiry | " + job.reference,
              text: [job.reference, job.receivedAt, "", formatIntakeMessage(job.data)].join("\n"),
            });
            job.mailed = Boolean(result.messageId);
          } catch {
            job.mailed = false;
          }
          if (!job.mailed) {
            console.warn("Enquiry email attempt failed", { reference: job.reference, attempt: job.mailAttempts });
            if (job.mailAttempts < maxAttempts) schedule(job.mailDue = retryAt(job.mailAttempts));
            else console.error("Enquiry email needs review", { reference: job.reference });
          }
          await this.ctx.storage.put(key, job);
        }
        if (job.state !== "queued") {
          // Retain synced enquiries for 30 days to recognise retries, then delete the local copy.
          if (job.completedAt && Date.now() - job.completedAt > 30 * 86400000)
            await this.ctx.storage.delete(key);
          continue;
        }
        if (job.crmDue && job.crmDue > Date.now()) {
          schedule(job.crmDue);
          continue;
        }
        try {
          await deliverToZoho(job.data, job.reference, job.receivedAt, this.env);
          job.state = "saved";
          job.completedAt = Date.now();
          console.info("Zoho intake delivered", { reference: job.reference });
        } catch (error) {
          job.attempts++;
          // Only fixed, known messages may enter logs; never log upstream bodies or customer data.
          const message = error instanceof Error ? error.message : "";
          const reason = /^(Zoho authentication failed|Zoho request failed [0-9]{3}|Zoho did not confirm contact|Zoho did not confirm enquiry note|Too many matches|Contact match needs review|Enquiry history needs review|Zoho delivery failed at (token_refresh|contact_lookup|contact_create|note_lookup|note_create): (TypeError|SyntaxError|AbortError|TimeoutError|RangeError|RuntimeError))$/.test(message)
            ? message : "Delivery exception or timeout";
          console.warn("Zoho intake delivery failed", {
            reference: job.reference, attempt: job.attempts, reason,
          });
          if (error instanceof ReviewRequired || job.attempts >= maxAttempts) {
            job.state = "review";
            console.error("Zoho intake needs operator review", { reference: job.reference });
          } else schedule(job.crmDue = retryAt(job.attempts));
        }
        await this.ctx.storage.put(key, job);
      }
      await this.ctx.storage.setAlarm(nextAlarm);
    });
  }
}
