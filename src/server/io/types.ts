import type { WeddingAccess } from "@/lib/access";

export type Cell = string | number | Date | null;
export type ColKind = "text" | "money" | "int" | "date";
export type Column = { header: string; width: number; kind: ColKind };

export type IoEntity = "guests" | "committee" | "transactions" | "tasks" | "vendors";

export type IoContext = Pick<WeddingAccess, "weddingId" | "memberId"> & {
  wedding: { title: string; partnerOne: string | null; partnerTwo: string | null; weddingDate: Date };
};

/** One importable/exportable table. Import reads the same headers the export writes. */
export type IoSpec = {
  key: IoEntity;
  title: string; // "Daftar Tamu"
  filename: string; // without extension
  landscape?: boolean;
  columns: Column[];
  /** Example rows shown in the downloadable template. */
  sample: Cell[][];
  exportRows(ctx: IoContext): Promise<Cell[][]>;
  /** Totals row for PDF only; `null` leaves the column blank. */
  footer?(rows: Cell[][]): Cell[] | null;
  /** Validates every row first; returns a function that writes them all in one transaction. */
  prepareImport(ctx: IoContext, rows: Record<string, string>[]): Promise<{ errors: string[]; commit: () => Promise<number> }>;
};

export type ImportState = { ok?: boolean; message?: string; errors?: string[] };
