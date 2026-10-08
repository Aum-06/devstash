"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  Copy,
  Code,
  Download,
  ExternalLink,
  FileText,
  Folder,
  Pencil,
  Pin,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { deleteItem as deleteItemAction, updateItem as updateItemAction, updateItemFlag as updateItemFlagAction } from "@/actions/items";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast as sonnerToast } from "sonner";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  FAVORITE_STAR_GOLD,
  ITEM_TYPE_ICONS,
  formatTypeLabel,
  timeAgo,
  type ItemIconName,
} from "@/components/dashboard/dashboard-helpers";
import { sanitizeColor } from "@/lib/constants";
import type { DashboardItemWithType, ItemDetail } from "@/lib/db/items";
import type { CollectionOption } from "@/lib/db/collections";
import { CodeEditor } from "@/components/items/CodeEditor";
import { CollectionDropdown } from "@/components/items/CollectionDropdown";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import {
  formatTagsForInput,
  isValidHttpUrl,
  parseTagsInput,
  showsContentField,
  showsFileField,
  showsLanguageField,
  showsMarkdownField,
  showsUrlField,
  type ItemFlagField,
  type UpdateItemInput,
} from "@/lib/item-update";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

type DrawerStatus = "loading" | "ready" | "error";

interface DrawerSelection {
  id: string;
  initial: DashboardItemWithType;
}

interface ItemDrawerContextValue {
  openItem: (item: DashboardItemWithType) => void;
  closeItem: () => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer(): ItemDrawerContextValue {
  const value = useContext(ItemDrawerContext);
  if (!value) throw new Error("useItemDrawer must be used inside ItemDrawerProvider");
  return value;
}

/** Wire format: dates arrive as ISO strings, converted back to Date. */
type ItemDetailJson = Omit<ItemDetail, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

function parseItemDetail(json: ItemDetailJson): ItemDetail {
  return {
    ...json,
    createdAt: new Date(json.createdAt),
    updatedAt: new Date(json.updatedAt),
  };
}

async function fetchItemDetail(id: string, signal: AbortSignal): Promise<ItemDetail> {
  const response = await fetch(`/api/items/${id}`, { signal });
  if (!response.ok) throw new Error(`Item fetch failed: ${response.status}`);
  const body = (await response.json()) as { success: boolean; item?: ItemDetailJson };
  if (!body.success || !body.item) throw new Error("Item not found");
  return parseItemDetail(body.item);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isExternalHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function ItemDrawerProvider({
  children,
  collections,
}: {
  children: ReactNode;
  collections?: CollectionOption[];
}) {
  const [selection, setSelection] = useState<DrawerSelection | null>(null);
  const [detail, setDetail] = useState<ItemDetail | null>(null);
  const [status, setStatus] = useState<DrawerStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const cacheRef = useRef(new Map<string, ItemDetail>());
  const requestRef = useRef(0);

  const openItem = useCallback((item: DashboardItemWithType) => {
    requestRef.current += 1;
    const cached = cacheRef.current.get(item.id) ?? null;
    setSelection({ id: item.id, initial: item });
    setDetail(cached);
    setStatus(cached ? "ready" : "loading");
  }, []);

  const closeItem = useCallback(() => {
    requestRef.current += 1;
    setSelection(null);
  }, []);

  const retry = useCallback(() => {
    if (!selection) return;
    cacheRef.current.delete(selection.id);
    requestRef.current += 1;
    setStatus("loading");
    setAttempt((value) => value + 1);
  }, [selection]);

  const updateDetail = useCallback((item: ItemDetail) => {
    cacheRef.current.set(item.id, item);
    setDetail((current) => (current?.id === item.id ? item : current));
  }, []);

  const deleteDetail = useCallback((id: string) => {
    cacheRef.current.delete(id);
    requestRef.current += 1;
    setSelection((current) => (current?.id === id ? null : current));
    setDetail((current) => (current?.id === id ? null : current));
  }, []);
  useEffect(() => {
    if (!selection) return;
    const cached = cacheRef.current.get(selection.id);
    if (cached) {
      setDetail(cached);
      setStatus("ready");
      return;
    }
    const current = requestRef.current;
    const controller = new AbortController();
    setStatus("loading");
    fetchItemDetail(selection.id, controller.signal)
      .then((item) => {
        if (requestRef.current !== current) return;
        cacheRef.current.set(selection.id, item);
        setDetail(item);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || requestRef.current !== current) return;
        logger.error("Item drawer fetch failed", error);
        setStatus("error");
      });
    return () => controller.abort();
  }, [selection, attempt]);

  return (
    <ItemDrawerContext.Provider value={{ openItem, closeItem }}>
      {children}
      {selection && (
        <ItemDrawerSheet
          key={selection.id}
          selection={selection}
          detail={detail}
          status={status}
          collectionOptions={collections ?? []}
          onClose={closeItem}
          onRetry={retry}
          onSaved={updateDetail}
          onDeleted={deleteDetail}
        />
      )}
    </ItemDrawerContext.Provider>
  );
}

interface EditFields {
  title: string;
  description: string;
  tags: string;
  content: string;
  language: string;
  url: string;
}

const EMPTY_EDIT_FIELDS: EditFields = {
  title: "",
  description: "",
  tags: "",
  content: "",
  language: "",
  url: "",
};

function fieldsFromDetail(detail: ItemDetail): EditFields {
  return {
    title: detail.title,
    description: detail.description ?? "",
    tags: formatTagsForInput(detail.tags),
    content: detail.content ?? "",
    language: detail.language ?? "",
    url: detail.url ?? "",
  };
}

function ItemDrawerSheet({
  selection,
  detail,
  status,
  collectionOptions,
  onClose,
  onRetry,
  onSaved,
  onDeleted,
}: {
  selection: DrawerSelection;
  detail: ItemDetail | null;
  status: DrawerStatus;
  collectionOptions: CollectionOption[];
  onClose: () => void;
  onRetry: () => void;
  onSaved: (item: ItemDetail) => void;
  onDeleted: (id: string) => void;
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [fields, setFields] = useState<EditFields>(EMPTY_EDIT_FIELDS);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; url?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toggling, setToggling] = useState<ItemFlagField | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; message: string } | null>(
    null,
  );

  const view = detail ?? selection.initial;
  const Icon = ITEM_TYPE_ICONS[view.itemType.icon as ItemIconName] ?? Code;
  const safeColor = sanitizeColor(view.itemType.color);

  // Note: the sheet is keyed by selection.id at the call site, so switching
  // items remounts it — edit mode, drafts, and toasts reset naturally.

  // Toasts auto-dismiss.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const startEditing = (): void => {
    if (!detail) return;
    setFields(fieldsFromDetail(detail));
    setSelectedCollections(detail.collections.map((collection) => collection.id));
    setFieldErrors({});
    setSaveError(null);
    setIsEditing(true);
  };

  const cancelEditing = (): void => {
    setIsEditing(false);
    setFieldErrors({});
    setSaveError(null);
  };

  const handleFieldChange = (field: keyof EditFields, value: string): void => {
    setFields((current) => ({ ...current, [field]: value }));
  };

  const persistEdit = async (input: UpdateItemInput): Promise<void> => {
    if (!detail) return;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await updateItemAction(detail.id, input);
      if (result.success && result.data) {
        // Flight may hand back ISO strings — normalize either way.
        onSaved({
          ...result.data,
          createdAt: new Date(result.data.createdAt),
          updatedAt: new Date(result.data.updatedAt),
        });
        setIsEditing(false);
        setToast({ kind: "success", message: "Item saved" });
        router.refresh();
      } else {
        const message = result.error ?? "Couldn't save changes";
        setSaveError(message);
        setToast({ kind: "error", message });
      }
    } catch (error) {
      logger.error("Item drawer save failed", error);
      const message = "Couldn't save changes";
      setSaveError(message);
      setToast({ kind: "error", message });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClick = (): void => {
    if (!detail || saving) return;
    const errors: { title?: string; url?: string } = {};
    if (fields.title.trim() === "") errors.title = "Title is required";
    if (
      showsUrlField(detail.itemType.name) &&
      fields.url.trim() !== "" &&
      !isValidHttpUrl(fields.url.trim())
    ) {
      errors.url = "Enter a valid URL";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    // Raw strings go to the server — Zod trims and nulls blanks (source of truth).
    void persistEdit({
      title: fields.title.trim(),
      description: fields.description,
      content: fields.content,
      url: fields.url,
      language: fields.language,
      tags: parseTagsInput(fields.tags),
      collectionIds: selectedCollections,
    });
  };

  const saveDisabled = fields.title.trim() === "" || saving;

  const persistFlag = async (field: ItemFlagField, value: boolean): Promise<void> => {
    if (!detail) return;
    setToggling(field);
    try {
      const result = await updateItemFlagAction(detail.id, { field, value });
      if (result.success && result.data) {
        // Flight may hand back ISO strings — normalize either way.
        onSaved({
          ...result.data,
          createdAt: new Date(result.data.createdAt),
          updatedAt: new Date(result.data.updatedAt),
        });
        router.refresh();
      } else {
        const message = result.error ?? "Couldn't update item";
        setToast({ kind: "error", message });
      }
    } catch (error) {
      logger.error("Item drawer flag toggle failed", error);
      setToast({ kind: "error", message: "Couldn't update item" });
    } finally {
      setToggling(null);
    }
  };

  const handleToggleFlag = (field: ItemFlagField): void => {
    if (!detail || toggling) return;
    void persistFlag(field, !detail[field]);
  };

  const handleDeleteConfirm = (): void => {
    if (!detail || deleting) return;
    const deletedId = detail.id;
    setDeleting(true);
    void (async () => {
      try {
        const result = await deleteItemAction(deletedId);
        if (result.success) {
          // Global toast survives the drawer unmount below; the drawer-local
          // toast would disappear with the sheet, so it isn't used here.
          sonnerToast.success("Item deleted");
          onDeleted(deletedId);
          router.refresh();
        } else {
          const message = result.error ?? "Couldn't delete item";
          setDeleteOpen(false);
          setToast({ kind: "error", message });
        }
      } catch (error) {
        logger.error("Item drawer delete failed", error);
        setDeleteOpen(false);
        setToast({ kind: "error", message: "Couldn't delete item" });
      } finally {
        setDeleting(false);
      }
    })();
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="gap-0 p-0 sm:max-w-md">
        <div className="border-b px-6 py-4 pr-12">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground">
            ITEM PREVIEW
          </p>
          <SheetTitle className="sr-only">{view.title}</SheetTitle>
          {isEditing && detail ? (
            <EditActionBar
              saving={saving}
              saveDisabled={saveDisabled}
              onCancel={cancelEditing}
              onSave={handleSaveClick}
            />
          ) : (
            <ItemToolbar
              isFavorite={view.isFavorite}
              isPinned={view.isPinned}
              copyText={
                detail
                  ? (detail.content ?? detail.url ?? detail.title)
                  : selection.initial.title
              }
              onEdit={detail ? startEditing : undefined}
              onToggleFavorite={detail ? () => handleToggleFlag("isFavorite") : undefined}
              onTogglePin={detail ? () => handleToggleFlag("isPinned") : undefined}
              onDelete={detail ? () => setDeleteOpen(true) : undefined}
              toggling={toggling}
            />
          )}
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <span className="flex items-center gap-1.5">
            <Icon
              aria-hidden="true"
              className="size-4"
              style={safeColor ? { color: safeColor } : undefined}
            />
            <Badge
              variant="outline"
              className="border-0 bg-transparent p-0 text-[13px] font-medium"
              style={safeColor ? { color: safeColor } : undefined}
            >
              {formatTypeLabel(view.itemType.name)}
            </Badge>
          </span>
          {status === "error" ? (
            <ItemDrawerError onRetry={onRetry} />
          ) : status === "loading" || !detail ? (
            <ItemDrawerSkeleton
              title={selection.initial.title}
              description={selection.initial.description}
            />
          ) : isEditing ? (
            <ItemEditForm
              detail={detail}
              fields={fields}
              fieldErrors={fieldErrors}
              saveError={saveError}
              saving={saving}
              collectionOptions={collectionOptions}
              selectedCollections={selectedCollections}
              onCollectionsChange={setSelectedCollections}
              onChange={handleFieldChange}
            />
          ) : (
            <ItemDetailBody detail={detail} />
          )}
        </div>
        {toast && <DrawerToast toast={toast} />}
        <AlertDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            if (!deleting) setDeleteOpen(open);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete item?</AlertDialogTitle>
              <AlertDialogDescription>
                {`"${detail?.title ?? "This item"}" will be permanently deleted. This action cannot be undone.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={deleting}
                onClick={(event) => {
                  // Keep the dialog open during the async delete — success
                  // unmounts the whole sheet, failure shows a drawer toast.
                  event.preventDefault();
                  handleDeleteConfirm();
                }}
              >
                {deleting ? "Deleting…" : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}

function ItemDetailBody({ detail }: { detail: ItemDetail }) {
  const collectionNames = detail.collections.map((c) => c.name);
  const isCode = showsLanguageField(detail.itemType.name);
  const isMarkdown = showsMarkdownField(detail.itemType.name);
  return (
    <div>
      <h2 className="mt-3 text-xl font-bold leading-tight">{detail.title}</h2>
      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Folder aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate">
          {collectionNames.length > 0 ? collectionNames.join(", ") : "Uncategorized"}
        </span>
        <span aria-hidden="true">·</span>
        <span className="shrink-0">{timeAgo(detail.updatedAt)}</span>
      </p>
      {detail.description && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {detail.description}
        </p>
      )}
      {detail.content ? (
        isCode ? (
          <div className="mt-4">
            <CodeEditor
              value={detail.content}
              language={detail.language}
              displayLanguage={
                detail.language ?? formatTypeLabel(detail.itemType.name)
              }
              readOnly
              ariaLabel={`${formatTypeLabel(detail.itemType.name)} content`}
            />
          </div>
        ) : isMarkdown ? (
          <div className="mt-4">
            <MarkdownEditor value={detail.content} readOnly />
          </div>
        ) : (
        <div className="mt-4 overflow-hidden rounded-xl border">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <span aria-hidden="true" className="flex gap-1">
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
              <span className="size-1.5 rounded-full bg-muted-foreground/50" />
            </span>
            <span className="ml-auto">
              {detail.language ?? formatTypeLabel(detail.itemType.name)}
              {detail.tags.length > 0 &&
                ` · ${detail.tags.length} ${detail.tags.length === 1 ? "tag" : "tags"}`}
            </span>
          </div>
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap p-3 text-[13px] leading-relaxed">
            {detail.content}
          </pre>
        </div>
        )
      ) : null}
      {detail.url ? (
        isExternalHttpUrl(detail.url) ? (
          <a
            href={detail.url}
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{detail.url}</span>
          </a>
        ) : (
          <p className="mt-4 truncate rounded-xl border px-3 py-2.5 text-sm text-muted-foreground">
            {detail.url}
          </p>
        )
      ) : null}
      {showsFileField(detail.itemType.name) &&
      (detail.fileName || detail.fileUrl) ? (
        <FileAttachment detail={detail} />
      ) : detail.fileName || detail.fileUrl ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{detail.fileName ?? detail.fileUrl}</span>
          {detail.fileSize != null && (
            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
              {formatFileSize(detail.fileSize)}
            </span>
          )}
        </p>
      ) : null}
      {detail.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {detail.tags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="rounded-lg">
              #{tag.name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function FileAttachment({ detail }: { detail: ItemDetail }) {
  const isImage = detail.itemType.name.toLowerCase() === "image";
  const downloadHref = `/api/items/${detail.id}/download`;
  return (
    <div className="mt-4">
      {isImage ? (
        <div className="overflow-hidden rounded-xl border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${downloadHref}?disposition=inline`}
            alt={detail.title}
            className="max-h-64 w-full bg-muted/30 object-contain"
          />
        </div>
      ) : null}
      <p className="mt-2 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm">
        <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{detail.fileName ?? detail.fileUrl}</span>
        {detail.fileSize != null && (
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            {formatFileSize(detail.fileSize)}
          </span>
        )}
      </p>
      <a
        href={downloadHref}
        download={detail.fileName ?? "download"}
        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-500 px-3 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Download aria-hidden="true" className="size-4" />
        Download
      </a>
    </div>
  );
}

function ItemDrawerSkeleton({
  title,
  description,
}: {
  title: string;
  description: string | null;
}) {
  return (
    <div aria-label="Loading item details">
      <h2 className="mt-3 text-xl font-bold leading-tight">{title}</h2>
      {description && (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>
      )}
      <div className="mt-4 space-y-2">
        <div className="h-3 animate-pulse rounded bg-muted" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
      </div>
      <div className="mt-4 h-32 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

function ItemDrawerError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mt-6 text-center">
      <p className="text-sm font-medium">Couldn&apos;t load this item</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Something went wrong while fetching the full details.
      </p>
      <Button type="button" variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function EditActionBar({
  saving,
  saveDisabled,
  onCancel,
  onSave,
}: {
  saving: boolean;
  saveDisabled: boolean;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="mt-3 flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="flex-1"
        disabled={saving}
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button
        type="button"
        size="sm"
        className="flex-1"
        disabled={saveDisabled}
        onClick={onSave}
      >
        {saving ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}

const EDIT_TEXTAREA_CLASSES =
  "flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

const EDIT_LABEL_CLASSES =
  "mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase";

function ItemEditForm({
  detail,
  fields,
  fieldErrors,
  saveError,
  saving,
  collectionOptions,
  selectedCollections,
  onCollectionsChange,
  onChange,
}: {
  detail: ItemDetail;
  fields: EditFields;
  fieldErrors: { title?: string; url?: string };
  saveError: string | null;
  saving: boolean;
  collectionOptions: CollectionOption[];
  selectedCollections: string[];
  onCollectionsChange: (next: string[]) => void;
  onChange: (field: keyof EditFields, value: string) => void;
}) {
  const typeName = detail.itemType.name;
  // The item may belong to collections missing from the picker options
  // (stale fetch) — include them so current memberships stay visible and
  // are preserved on save.
  const knownOptionIds = new Set(collectionOptions.map((option) => option.id));
  const effectiveOptions: CollectionOption[] = [
    ...collectionOptions,
    ...detail.collections
      .filter((collection) => !knownOptionIds.has(collection.id))
      .map((collection) => ({ id: collection.id, name: collection.name })),
  ];

  return (
    <div className="mt-3 space-y-4">
      <div>
        <label htmlFor="item-edit-title" className={EDIT_LABEL_CLASSES}>
          Title
        </label>
        <Input
          id="item-edit-title"
          value={fields.title}
          onChange={(event) => onChange("title", event.target.value)}
          disabled={saving}
          aria-invalid={fieldErrors.title ? true : undefined}
          placeholder="Item title"
        />
        {fieldErrors.title && (
          <p role="alert" className="mt-1 text-xs text-red-400">
            {fieldErrors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="item-edit-description" className={EDIT_LABEL_CLASSES}>
          Description <span className="normal-case">(optional)</span>
        </label>
        <textarea
          id="item-edit-description"
          rows={3}
          value={fields.description}
          onChange={(event) => onChange("description", event.target.value)}
          disabled={saving}
          placeholder="What is this for?"
          className={EDIT_TEXTAREA_CLASSES}
        />
      </div>

      <div>
        <label htmlFor="item-edit-tags" className={EDIT_LABEL_CLASSES}>
          Tags
        </label>
        <Input
          id="item-edit-tags"
          value={fields.tags}
          onChange={(event) => onChange("tags", event.target.value)}
          disabled={saving}
          placeholder="react, hooks"
        />
        <p className="mt-1 text-xs text-muted-foreground">Comma-separated</p>
      </div>

      <CollectionDropdown
        id="item-edit-collections"
        options={effectiveOptions}
        selected={selectedCollections}
        onChange={onCollectionsChange}
        disabled={saving}
      />

      {showsContentField(typeName) && (
        <div>
          <span id="item-edit-content-label" className={EDIT_LABEL_CLASSES}>
            Content
          </span>
          {showsLanguageField(typeName) ? (
            <CodeEditor
              value={fields.content}
              language={fields.language}
              displayLanguage={
                fields.language.trim() || formatTypeLabel(typeName)
              }
              readOnly={saving}
              onChange={(value) => onChange("content", value)}
              ariaLabel="Content"
            />
          ) : showsMarkdownField(typeName) ? (
            <MarkdownEditor
              value={fields.content}
              readOnly={saving}
              onChange={(value) => onChange("content", value)}
              ariaLabel="Content"
            />
          ) : (
          <textarea
            id="item-edit-content"
            rows={8}
            value={fields.content}
            onChange={(event) => onChange("content", event.target.value)}
            disabled={saving}
            spellCheck={false}
            className={`${EDIT_TEXTAREA_CLASSES} font-mono text-[13px]`}
          />
          )}
        </div>
      )}

      {showsLanguageField(typeName) && (
        <div>
          <label htmlFor="item-edit-language" className={EDIT_LABEL_CLASSES}>
            Language
          </label>
          <Input
            id="item-edit-language"
            value={fields.language}
            onChange={(event) => onChange("language", event.target.value)}
            disabled={saving}
            placeholder="typescript"
          />
        </div>
      )}

      {showsUrlField(typeName) && (
        <div>
          <label htmlFor="item-edit-url" className={EDIT_LABEL_CLASSES}>
            URL
          </label>
          <Input
            id="item-edit-url"
            inputMode="url"
            value={fields.url}
            onChange={(event) => onChange("url", event.target.value)}
            disabled={saving}
            aria-invalid={fieldErrors.url ? true : undefined}
            placeholder="https://example.com"
          />
          {fieldErrors.url && (
            <p role="alert" className="mt-1 text-xs text-red-400">
              {fieldErrors.url}
            </p>
          )}
        </div>
      )}

      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/50 px-3 py-2 text-sm text-red-100"
        >
          {saveError}
        </p>
      )}

      <dl className="space-y-2 rounded-xl border bg-muted/30 px-3 py-2.5 text-sm">
        <div className="flex items-baseline gap-2">
          <dt className="w-24 shrink-0 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Type
          </dt>
          <dd>{formatTypeLabel(typeName)}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="w-24 shrink-0 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            Updated
          </dt>
          <dd className="text-muted-foreground">{timeAgo(detail.updatedAt)}</dd>
        </div>
      </dl>
    </div>
  );
}

function DrawerToast({
  toast,
}: {
  toast: { kind: "success" | "error"; message: string };
}) {
  return (
    <div
      role={toast.kind === "error" ? "alert" : "status"}
      className={cn(
        "absolute inset-x-6 bottom-4 flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm shadow-lg",
        toast.kind === "success"
          ? "border-emerald-500/40 bg-emerald-950 text-emerald-100"
          : "border-red-500/40 bg-red-950 text-red-100",
      )}
    >
      {toast.kind === "success" ? (
        <Check aria-hidden="true" className="size-4 shrink-0" />
      ) : (
        <X aria-hidden="true" className="size-4 shrink-0" />
      )}
      <span className="truncate">{toast.message}</span>
    </div>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

function ToolbarButton({
  label,
  upcoming,
  pressed,
  disabled,
  onClick,
  className,
  children,
}: {
  label: string;
  upcoming?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "size-8 rounded-lg",
        upcoming && "cursor-not-allowed hover:bg-transparent",
        className,
      )}
      title={upcoming ? "Coming soon" : undefined}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={upcoming || undefined}
      disabled={disabled}
      onClick={upcoming ? (event) => event.preventDefault() : onClick}
    >
      {children}
    </Button>
  );
}

function ItemToolbar({
  isFavorite,
  isPinned,
  copyText,
  onEdit,
  onToggleFavorite,
  onTogglePin,
  onDelete,
  toggling,
}: {
  isFavorite: boolean;
  isPinned: boolean;
  copyText: string;
  onEdit?: () => void;
  onToggleFavorite?: () => void;
  onTogglePin?: () => void;
  onDelete?: () => void;
  toggling?: ItemFlagField | null;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = async (): Promise<void> => {
    if (!(await copyToClipboard(copyText))) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-3 flex items-center gap-1 rounded-xl border bg-muted/30 p-1">
      {onToggleFavorite ? (
        <ToolbarButton
          label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          pressed={isFavorite}
          disabled={toggling === "isFavorite"}
          onClick={onToggleFavorite}
        >
          <Star
            aria-hidden="true"
            fill={isFavorite ? FAVORITE_STAR_GOLD : "none"}
            stroke={isFavorite ? FAVORITE_STAR_GOLD : "currentColor"}
            className={cn(!isFavorite && "text-foreground/70")}
          />
        </ToolbarButton>
      ) : (
        <ToolbarButton
          label={isFavorite ? "Favorited (coming soon)" : "Favorite (coming soon)"}
          upcoming
        >
          <Star
            aria-hidden="true"
            fill={isFavorite ? FAVORITE_STAR_GOLD : "none"}
            stroke={isFavorite ? FAVORITE_STAR_GOLD : "currentColor"}
            className={cn(!isFavorite && "text-foreground/70")}
          />
        </ToolbarButton>
      )}
      {onTogglePin ? (
        <ToolbarButton
          label={isPinned ? "Unpin item" : "Pin item"}
          pressed={isPinned}
          disabled={toggling === "isPinned"}
          onClick={onTogglePin}
        >
          <Pin
            aria-hidden="true"
            className={cn(
              isPinned ? "fill-violet-400 text-violet-400" : "text-foreground/70",
            )}
          />
        </ToolbarButton>
      ) : (
        <ToolbarButton
          label={isPinned ? "Pinned (coming soon)" : "Pin item (coming soon)"}
          upcoming
        >
          <Pin
            aria-hidden="true"
            className={cn(
              isPinned ? "fill-violet-400 text-violet-400" : "text-foreground/70",
            )}
          />
        </ToolbarButton>
      )}
      <ToolbarButton label={copied ? "Copied" : "Copy contents"} onClick={handleCopy}>
        {copied ? (
          <Check aria-hidden="true" className="text-emerald-400" />
        ) : (
          <Copy aria-hidden="true" className="text-foreground/70" />
        )}
      </ToolbarButton>
      {onEdit ? (
        <ToolbarButton label="Edit item" onClick={onEdit}>
          <Pencil aria-hidden="true" className="text-foreground/70" />
        </ToolbarButton>
      ) : (
        <ToolbarButton label="Edit item (coming soon)" upcoming>
          <Pencil aria-hidden="true" className="text-foreground/70" />
        </ToolbarButton>
      )}
      {onDelete ? (
        <ToolbarButton
          label="Delete item"
          onClick={onDelete}
          className="ml-auto hover:text-red-400"
        >
          <Trash2 aria-hidden="true" className="text-red-400/80" />
        </ToolbarButton>
      ) : (
        <ToolbarButton
          label="Delete item (coming soon)"
          upcoming
          className="ml-auto hover:text-red-400"
        >
          <Trash2 aria-hidden="true" className="text-red-400/80" />
        </ToolbarButton>
      )}
    </div>
  );
}
