import { Affiliate } from "@/lib/model";
import { buildWorkbook, download, toXlsx, workbookName } from "@/lib/workbook";
import { now, useApp } from "./ui";

/** Builds, optionally downloads, and records a workbook linked to the source document. */
export function useWorkbook() {
  const { s, eng, set } = useApp();
  return (a: Affiliate, withDownload = true) => {
    const name = workbookName(a, s.project.drawingNo);
    if (withDownload) download(name, toXlsx(buildWorkbook(a, s.entries, eng)), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    set((st) => ({ books: [{ name, affiliate: a, at: now(), rev: st.revision }, ...st.books.filter((b) => b.affiliate !== a)] }));
  };
}
