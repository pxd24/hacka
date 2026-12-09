import { describe, expect, it } from "vitest";
import { createLocalRepository, createMemoryStore } from "./localRepository";
import type { Attempt } from "../types";

const attempt = (over: Partial<Attempt>): Attempt => ({
  id: "a1", bankId: "bank-aurora", employeeId: "emp-aur-01", challengeId: "c1",
  startedAt: "2026-12-09T10:00:00Z", submittedAt: "2026-12-09T10:05:00Z",
  answers: {}, criterionScores: {}, score: 80, xpAwarded: 40, ...over,
});

describe("demo repository tenant isolation", () => {
  it("returns only the requested bank's employees and departments", async () => {
    const repo = createLocalRepository(createMemoryStore());
    const aurora = await repo.listEmployees("bank-aurora");
    const kestrel = await repo.listEmployees("bank-kestrel");
    expect(aurora.length).toBeGreaterThan(0);
    expect(aurora.every((e) => e.bankId === "bank-aurora")).toBe(true);
    expect(kestrel.every((e) => e.bankId === "bank-kestrel")).toBe(true);
    expect((await repo.listDepartments("bank-kestrel")).every((d) => d.bankId === "bank-kestrel")).toBe(true);
  });

  it("cannot fetch another bank's employee by id", async () => {
    const repo = createLocalRepository(createMemoryStore());
    expect(await repo.getEmployee("bank-kestrel", "emp-aur-01")).toBeNull();
  });

  it("keeps attempts separated by bank", async () => {
    const repo = createLocalRepository(createMemoryStore());
    await repo.saveAttempt(attempt({ id: "a1" }));
    await repo.saveAttempt(attempt({ id: "a2", bankId: "bank-kestrel", employeeId: "emp-kes-01" }));
    expect((await repo.listAttempts("bank-aurora")).map((a) => a.id)).toEqual(["a1"]);
    expect((await repo.listAttempts("bank-kestrel")).map((a) => a.id)).toEqual(["a2"]);
  });

  it("rejects an attempt filed under the wrong bank", async () => {
    const repo = createLocalRepository(createMemoryStore());
    await expect(repo.saveAttempt(attempt({ bankId: "bank-kestrel" }))).rejects.toThrow();
  });

  it("survives corrupted storage", async () => {
    const store = createMemoryStore();
    store.setItem("app.demo.attempts.v1", "{not json");
    expect(await createLocalRepository(store).listAttempts("bank-aurora")).toEqual([]);
  });
});
