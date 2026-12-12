// Pure budget arithmetic. Kept free of Prisma so it can be unit tested and so
// every screen derives the same numbers from the same rules (PRD 7.1, 7.3, 7.4).

export type TxLike = {
  type: "EXPENSE" | "INCOME";
  status: "PLANNED" | "PAID" | "CANCELLED";
  amount: number;
  vendorId?: string | null;
  categoryId?: string | null;
};

export type BudgetSummary = {
  totalBudget: number | null;
  plannedBudget: number;
  paidExpenses: number;
  outstandingPayment: number;
  remainingBudget: number | null;
  availableAfterCommitments: number | null;
  usedRatio: number | null;
};

export function sumWhere(txs: TxLike[], type: TxLike["type"], status: TxLike["status"]) {
  return txs.reduce((acc, t) => (t.type === type && t.status === status ? acc + t.amount : acc), 0);
}

export function summarizeBudget(
  totalBudget: number | null,
  categoryPlanned: number[],
  txs: TxLike[],
): BudgetSummary {
  const plannedBudget = categoryPlanned.reduce((a, b) => a + b, 0);
  const paidExpenses = sumWhere(txs, "EXPENSE", "PAID");
  const outstandingPayment = sumWhere(txs, "EXPENSE", "PLANNED");
  const remainingBudget = totalBudget == null ? null : totalBudget - paidExpenses;
  return {
    totalBudget,
    plannedBudget,
    paidExpenses,
    outstandingPayment,
    remainingBudget,
    availableAfterCommitments: remainingBudget == null ? null : remainingBudget - outstandingPayment,
    usedRatio: totalBudget ? paidExpenses / totalBudget : null,
  };
}

export type VendorBalance = { agreed: number | null; paid: number; planned: number; balance: number | null };

export function vendorBalance(agreedPrice: number | null, txs: TxLike[]): VendorBalance {
  const paid = sumWhere(txs, "EXPENSE", "PAID");
  const planned = sumWhere(txs, "EXPENSE", "PLANNED");
  return { agreed: agreedPrice, paid, planned, balance: agreedPrice == null ? null : agreedPrice - paid };
}

export function categoryBreakdown(
  categories: { id: string; name: string; plannedAmount: number }[],
  txs: TxLike[],
) {
  return categories.map((c) => {
    const own = txs.filter((t) => t.categoryId === c.id);
    return {
      id: c.id,
      name: c.name,
      planned: c.plannedAmount,
      paid: sumWhere(own, "EXPENSE", "PAID"),
      outstanding: sumWhere(own, "EXPENSE", "PLANNED"),
    };
  });
}

export type LedgerTx = TxLike & { budgetAmount?: number | null; billedAmount?: number | null; dpAmount?: number | null };

/**
 * Column totals for a group of budget rows. Cancelled rows and income are left
 * out of the planning columns; `paid` and `outstanding` follow the same rules
 * as the rest of the app (only EXPENSE + PAID is spent).
 */
export function ledgerTotals(txs: LedgerTx[]) {
  const spend = txs.filter((t) => t.type === "EXPENSE" && t.status !== "CANCELLED");
  const add = (pick: (t: LedgerTx) => number | null | undefined) => spend.reduce((a, t) => a + (pick(t) ?? 0), 0);
  return {
    budget: add((t) => t.budgetAmount),
    billed: add((t) => t.billedAmount),
    dp: add((t) => t.dpAmount),
    amount: add((t) => t.amount),
    paid: sumWhere(txs, "EXPENSE", "PAID"),
    outstanding: sumWhere(txs, "EXPENSE", "PLANNED"),
  };
}

/** Whole days from `now` to `target`, counted on calendar dates in the given IANA zone. */
export function daysUntil(target: Date, now: Date, timeZone = "Asia/Jakarta") {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const a = Date.parse(fmt.format(now));
  const b = Date.parse(fmt.format(target));
  return Math.round((b - a) / 86_400_000);
}
