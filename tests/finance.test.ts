import { describe, expect, it } from "vitest";
import { summarizeBudget, vendorBalance, categoryBreakdown, daysUntil, ledgerTotals, type TxLike } from "../src/lib/finance";

const tx = (type: TxLike["type"], status: TxLike["status"], amount: number, extra: Partial<TxLike> = {}): TxLike => ({ type, status, amount, ...extra });

describe("summarizeBudget (PRD 7.3)", () => {
  it("matches the PRD illustration", () => {
    const s = summarizeBudget(80_000_000, [], [tx("EXPENSE", "PAID", 35_000_000), tx("EXPENSE", "PLANNED", 15_000_000)]);
    expect(s.paidExpenses).toBe(35_000_000);
    expect(s.remainingBudget).toBe(45_000_000);
    expect(s.outstandingPayment).toBe(15_000_000);
    expect(s.availableAfterCommitments).toBe(30_000_000);
    expect(s.usedRatio).toBeCloseTo(0.4375);
  });

  it("only counts PAID expenses as spending", () => {
    const s = summarizeBudget(10, [], [tx("INCOME", "PAID", 5), tx("EXPENSE", "CANCELLED", 3), tx("EXPENSE", "PAID", 2)]);
    expect(s.paidExpenses).toBe(2);
    expect(s.outstandingPayment).toBe(0);
  });

  it("paying an outstanding bill moves it from outstanding to paid", () => {
    const before = summarizeBudget(100, [], [tx("EXPENSE", "PLANNED", 40)]);
    const after = summarizeBudget(100, [], [tx("EXPENSE", "PAID", 40)]);
    expect(before.outstandingPayment - after.outstandingPayment).toBe(40);
    expect(after.availableAfterCommitments).toBe(before.availableAfterCommitments);
  });

  it("handles a missing total budget", () => {
    const s = summarizeBudget(null, [1, 2], [tx("EXPENSE", "PAID", 3)]);
    expect(s.remainingBudget).toBeNull();
    expect(s.plannedBudget).toBe(3);
  });
});

describe("vendorBalance (PRD 7.4)", () => {
  it("agreed minus paid", () => {
    const b = vendorBalance(25_000_000, [tx("EXPENSE", "PAID", 10_000_000), tx("EXPENSE", "PLANNED", 15_000_000)]);
    expect(b.balance).toBe(15_000_000);
    expect(b.planned).toBe(15_000_000);
  });
  it("no agreed price means no balance", () => {
    expect(vendorBalance(null, []).balance).toBeNull();
  });
});

describe("categoryBreakdown", () => {
  it("splits by category id", () => {
    const rows = categoryBreakdown(
      [
        { id: "a", name: "A", plannedAmount: 10 },
        { id: "b", name: "B", plannedAmount: 5 },
      ],
      [tx("EXPENSE", "PAID", 4, { categoryId: "a" }), tx("EXPENSE", "PLANNED", 6, { categoryId: "a" }), tx("EXPENSE", "PAID", 1, { categoryId: "b" })],
    );
    expect(rows[0]).toMatchObject({ paid: 4, outstanding: 6 });
    expect(rows[1]).toMatchObject({ paid: 1, outstanding: 0 });
  });
});

describe("daysUntil", () => {
  it("counts calendar days in Jakarta time", () => {
    const wedding = new Date("2027-01-16T00:00:00+07:00");
    expect(daysUntil(wedding, new Date("2026-12-06T23:30:00+07:00"))).toBe(41);
    // 2026-12-06 18:00 UTC is already 7 Dec in Jakarta
    expect(daysUntil(wedding, new Date("2026-12-06T18:00:00Z"))).toBe(40);
    expect(daysUntil(wedding, new Date("2027-01-16T10:00:00+07:00"))).toBe(0);
  });
});

describe("ledgerTotals", () => {
  it("sums planning columns for live expenses only and keeps paid/outstanding rules", () => {
    const t = ledgerTotals([
      { ...tx("EXPENSE", "PAID", 6_000_000), budgetAmount: 50_000_000, billedAmount: 45_000_000, dpAmount: 6_000_000 },
      { ...tx("EXPENSE", "PLANNED", 39_000_000), billedAmount: 39_000_000 },
      { ...tx("EXPENSE", "CANCELLED", 9_000_000), budgetAmount: 9_000_000, billedAmount: 9_000_000 },
      { ...tx("INCOME", "PAID", 20_000_000), budgetAmount: 1 },
    ]);
    expect(t.budget).toBe(50_000_000);
    expect(t.billed).toBe(84_000_000);
    expect(t.dp).toBe(6_000_000);
    expect(t.amount).toBe(45_000_000);
    expect(t.paid).toBe(6_000_000);
    expect(t.outstanding).toBe(39_000_000);
  });

  it("treats missing figures as zero", () => {
    expect(ledgerTotals([tx("EXPENSE", "PLANNED", 10)])).toMatchObject({ budget: 0, billed: 0, dp: 0, amount: 10 });
  });
});
