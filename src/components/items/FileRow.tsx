import { Download, File, FileCode, FileSpreadsheet, FileText } from "lucide-react";

import { timeAgo } from "@/components/dashboard/dashboard-helpers";
import type { DashboardItemWithType } from "@/lib/db/items";
import { getCardCopyText } from "@/lib/item-copy";
import { CopyItemButton } from "@/components/items/CopyItemButton";
import { formatFileSize, getFileExtension } from "@/lib/file-upload";

export type FileRowIconKind = "text" | "code" | "sheet" | "file";

/**
 * Map a file name to its row icon kind by extension. Pure helper so the
 * extension → icon rule stays unit-testable.
 */
export function getFileRowIconKind(fileName: string | null | undefined): FileRowIconKind {
  const ext = getFileExtension(fileName ?? "");
  if (ext === ".pdf" || ext === ".txt" || ext === ".md") return "text";
  if (ext === ".csv") return "sheet";
  if (ext === ".json" || ext === ".yaml" || ext === ".yml" || ext === ".xml" || ext === ".toml" || ext === ".ini") {
    return "code";
  }
  return "file";
}

const FILE_ROW_ICONS = {
  text: FileText,
  code: FileCode,
  sheet: FileSpreadsheet,
  file: File,
} as const;

/**
 * Single-column list row for `file` items on `/items/files` (Google
 * Drive/Dropbox style). The surrounding `ItemCardDrawerTrigger` opens the
 * drawer on row click — the download `<a>` is exempt there (it bails on
 * `a,button`), so no explicit `stopPropagation` is needed.
 */
export function FileRow({ item }: { item: DashboardItemWithType }) {
  const displayName = item.fileName ?? item.title;
  const Icon = FILE_ROW_ICONS[getFileRowIconKind(displayName)];
  const sizeLabel = item.fileSize != null ? formatFileSize(item.fileSize) : null;
  const uploadedLabel = timeAgo(item.createdAt);
  const metaLabel = sizeLabel ? `${sizeLabel} • ${uploadedLabel}` : uploadedLabel;
  const downloadHref = `/api/items/${item.id}/download`;

  return (
    <div className="flex flex-col gap-2 rounded-2xl border bg-card px-4 py-3 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/50">
          <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium leading-snug">{displayName}</p>
          <p className="mt-0.5 text-xs text-muted-foreground sm:hidden">{metaLabel}</p>
        </div>
      </div>
      <div className="flex items-center gap-4 pl-[52px] text-xs text-muted-foreground sm:pl-0 sm:text-[13px]">
        {sizeLabel && <span className="hidden shrink-0 sm:inline">{sizeLabel}</span>}
        <span className="hidden shrink-0 sm:inline">{uploadedLabel}</span>
        <CopyItemButton text={getCardCopyText(item)} label={displayName} />
        <a
          href={downloadHref}
          download={displayName}
          aria-label={`Download ${displayName}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Download aria-hidden="true" className="size-3.5" />
          Download
        </a>
      </div>
    </div>
  );
}
