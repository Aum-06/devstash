"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { Link as LinkIcon, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createItem as createItemAction } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/items/CodeEditor";
import { CollectionDropdown } from "@/components/items/CollectionDropdown";
import type { CollectionOption } from "@/lib/db/collections";
import { FileUpload, type UploadedFile } from "@/components/items/FileUpload";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  ITEM_TYPE_ICONS,
  formatTypeLabel,
} from "@/components/dashboard/dashboard-helpers";
import {
  CREATABLE_ITEM_TYPES,
  type CreateItemTypeName,
} from "@/lib/item-create";
import {
  isValidHttpUrl,
  parseTagsInput,
  showsContentField,
  showsFileField,
  showsLanguageField,
  showsMarkdownField,
  showsUrlField,
} from "@/lib/item-update";
import { logger } from "@/lib/logger";
import { cn } from "@/lib/utils";

/** Static icon lookup for the seven creatable types (no render-time creation). */
const CREATE_TYPE_COMPONENTS = {
  snippet: ITEM_TYPE_ICONS.Code,
  prompt: ITEM_TYPE_ICONS.Sparkles,
  command: ITEM_TYPE_ICONS.Terminal,
  note: ITEM_TYPE_ICONS.StickyNote,
  file: ITEM_TYPE_ICONS.File,
  image: ITEM_TYPE_ICONS.Image,
  link: ITEM_TYPE_ICONS.Link,
} as const;

/** Accent colors (match the seeded system types) for the header + pills. */
const CREATE_TYPE_COLORS: Record<CreateItemTypeName, string> = {
  snippet: "#3b82f6",
  prompt: "#8b5cf6",
  command: "#f97316",
  note: "#fde047",
  file: "#6b7280",
  image: "#ec4899",
  link: "#10b981",
};

/** One-line hint shown under the dialog title for the selected type. */
const CREATE_TYPE_HINTS: Record<CreateItemTypeName, string> = {
  snippet: "Save a reusable code snippet.",
  prompt: "Save an AI prompt.",
  command: "Save a terminal command.",
  note: "Save a quick note.",
  file: "Upload a document or data file.",
  image: "Upload an image.",
  link: "Save a URL to your stash.",
};

interface ItemCreateContextValue {
  openCreate: (defaultType?: CreateItemTypeName) => void;
  closeCreate: () => void;
}

const ItemCreateContext = createContext<ItemCreateContextValue | null>(null);

export function useItemCreate(): ItemCreateContextValue {
  const value = useContext(ItemCreateContext);
  if (!value) throw new Error("useItemCreate must be used inside ItemCreateProvider");
  return value;
}

interface CreateFields {
  title: string;
  description: string;
  tags: string;
  content: string;
  language: string;
  url: string;
}

const EMPTY_CREATE_FIELDS: CreateFields = {
  title: "",
  description: "",
  tags: "",
  content: "",
  language: "",
  url: "",
};

const CREATE_LABEL_CLASSES =
  "mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase";

const CREATE_TEXTAREA_CLASSES =
  "flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

export function ItemCreateProvider({
  children,
  collections,
}: {
  children: ReactNode;
  collections?: CollectionOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [itemType, setItemType] = useState<CreateItemTypeName>("snippet");
  const [fields, setFields] = useState<CreateFields>(EMPTY_CREATE_FIELDS);
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const collectionOptions = collections ?? [];
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    content?: string;
    url?: string;
    file?: string;
  }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreate = useCallback((defaultType?: CreateItemTypeName) => {
    setItemType(defaultType ?? "snippet");
    setFields(EMPTY_CREATE_FIELDS);
    setUploaded(null);
    setSelectedCollections([]);
    setFieldErrors({});
    setSaveError(null);
    setOpen(true);
  }, []);

  const closeCreate = useCallback(() => {
    if (saving) return;
    setOpen(false);
  }, [saving]);

  const handleTypeChange = useCallback((next: CreateItemTypeName) => {
    setItemType(next);
    setUploaded(null);
    setFieldErrors({});
    setSaveError(null);
  }, []);

  const handleFieldChange = useCallback((field: keyof CreateFields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
  }, []);

  const handleCreate = useCallback(() => {
    if (saving) return;
    // Client-side checks mirror the server schema so mistakes surface
    // instantly — Zod in the action stays the source of truth.
    const errors: {
      title?: string;
      content?: string;
      url?: string;
      file?: string;
    } = {};
    if (fields.title.trim() === "") errors.title = "Title is required";
    if (showsFileField(itemType)) {
      if (!uploaded) errors.file = "Upload a file first";
    } else if (showsUrlField(itemType)) {
      if (fields.url.trim() === "") errors.url = "URL is required";
      else if (!isValidHttpUrl(fields.url.trim())) errors.url = "Enter a valid URL";
    } else {
      if (fields.content.trim() === "") errors.content = "Content is required";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setSaveError(null);
    void (async () => {
      try {
        const result = await createItemAction({
          itemType,
          title: fields.title.trim(),
          description: fields.description,
          content: fields.content,
          url: fields.url,
          language: fields.language,
          fileUrl: uploaded?.key ?? "",
          fileName: uploaded?.fileName ?? "",
          fileSize: uploaded?.fileSize ?? null,
          tags: parseTagsInput(fields.tags),
          collectionIds: selectedCollections,
        });
        if (result.success) {
          toast.success("Item created");
          setOpen(false);
          router.refresh();
        } else {
          setSaveError(result.error ?? "Couldn't create item");
        }
      } catch (error) {
        logger.error("Item create failed", error);
        setSaveError("Couldn't create item");
      } finally {
        setSaving(false);
      }
    })();
  }, [fields, itemType, router, saving, selectedCollections, uploaded]);

  const createDisabled =
    fields.title.trim() === "" ||
    saving ||
    (showsFileField(itemType) && !uploaded);
  const TypeIcon = CREATE_TYPE_COMPONENTS[itemType];
  const typeColor = CREATE_TYPE_COLORS[itemType];

  return (
    <ItemCreateContext.Provider value={{ openCreate, closeCreate }}>
      {children}
      <Dialog
        open={open}
        onOpenChange={(nextOpen: boolean) => {
          if (!nextOpen) closeCreate();
        }}
      >
        <DialogContent
          aria-label="New item"
          className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
        >
          <div className="flex items-center gap-3 border-b px-6 py-4 pr-12">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${typeColor}1a`, color: typeColor }}
            >
              <TypeIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle>New item</DialogTitle>
              <DialogDescription className="truncate">
                {CREATE_TYPE_HINTS[itemType]}
              </DialogDescription>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <div
            role="group"
            aria-label="Item type"
            className="grid grid-cols-4 gap-1.5 sm:grid-cols-7"
          >
            {CREATABLE_ITEM_TYPES.map((name) => {
              const Icon = CREATE_TYPE_COMPONENTS[name];
              const selected = itemType === name;
              const color = CREATE_TYPE_COLORS[name];
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  disabled={saving}
                  onClick={() => handleTypeChange(name)}
                  style={
                    selected
                      ? {
                          borderColor: `${color}80`,
                          backgroundColor: `${color}14`,
                          color,
                        }
                      : undefined
                  }
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
                    selected
                      ? "text-foreground"
                      : "text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {formatTypeLabel(name)}
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="item-create-title" className={CREATE_LABEL_CLASSES}>
              Title
            </label>
            <Input
              id="item-create-title"
              autoFocus
              value={fields.title}
              onChange={(event) => handleFieldChange("title", event.target.value)}
              disabled={saving}
              aria-invalid={fieldErrors.title ? true : undefined}
              placeholder="Give it a memorable title"
            />
            {fieldErrors.title && (
              <p role="alert" className="mt-1 text-xs text-red-400">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="item-create-description" className={CREATE_LABEL_CLASSES}>
                Description <span className="normal-case">(optional)</span>
              </label>
              <textarea
                id="item-create-description"
                rows={2}
                value={fields.description}
                onChange={(event) => handleFieldChange("description", event.target.value)}
                disabled={saving}
                placeholder="What is this for?"
                className={CREATE_TEXTAREA_CLASSES}
              />
            </div>

            <div>
              <label htmlFor="item-create-tags" className={CREATE_LABEL_CLASSES}>
                Tags <span className="normal-case">(optional)</span>
              </label>
              <Input
                id="item-create-tags"
                value={fields.tags}
                onChange={(event) => handleFieldChange("tags", event.target.value)}
                disabled={saving}
                placeholder="react, hooks"
              />
              <p className="mt-1 text-xs text-muted-foreground">Comma-separated</p>
            </div>
          </div>

          <CollectionDropdown
            id="item-create-collections"
            options={collectionOptions}
            selected={selectedCollections}
            onChange={setSelectedCollections}
            disabled={saving}
          />

          {showsFileField(itemType) ? (
            <div>
              <FileUpload
                key={itemType}
                kind={itemType as "file" | "image"}
                value={uploaded}
                onUploaded={setUploaded}
                onClear={() => setUploaded(null)}
                disabled={saving}
              />
              {fieldErrors.file && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {fieldErrors.file}
                </p>
              )}
            </div>
          ) : showsContentField(itemType) ? (
            showsLanguageField(itemType) ? (
              <div>
                <span
                  id="item-create-content-label"
                  className={CREATE_LABEL_CLASSES}
                >
                  Content
                </span>
                <CodeEditor
                  value={fields.content}
                  language={fields.language}
                  displayLanguage={
                    fields.language.trim() || formatTypeLabel(itemType)
                  }
                  readOnly={saving}
                  onChange={(value) => handleFieldChange("content", value)}
                  ariaLabel="Content"
                />
                {fieldErrors.content && (
                  <p role="alert" className="mt-1 text-xs text-red-400">
                    {fieldErrors.content}
                  </p>
                )}
              </div>
            ) : showsMarkdownField(itemType) ? (
            <div>
              <span
                id="item-create-content-label"
                className={CREATE_LABEL_CLASSES}
              >
                Content
              </span>
              <MarkdownEditor
                value={fields.content}
                readOnly={saving}
                onChange={(value) => handleFieldChange("content", value)}
                ariaLabel="Content"
              />
              {fieldErrors.content && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {fieldErrors.content}
                </p>
              )}
            </div>
            ) : (
            <div>
              <div className="overflow-hidden rounded-xl border transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
                <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                  <span aria-hidden="true" className="flex gap-1">
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                  </span>
                  <span id="item-create-content-label" className="font-medium">
                    Content
                  </span>
                  <span className="ml-auto">
                    {fields.language.trim() || formatTypeLabel(itemType)}
                  </span>
                </div>
                <textarea
                  id="item-create-content"
                  aria-labelledby="item-create-content-label"
                  aria-invalid={fieldErrors.content ? true : undefined}
                  value={fields.content}
                  onChange={(event) => handleFieldChange("content", event.target.value)}
                  disabled={saving}
                  spellCheck={false}
                  placeholder={
                    itemType === "command" ? "paste your command…" : "paste your content…"
                  }
                  className="h-24 w-full resize-none bg-transparent px-3 py-2 font-mono text-[13px] outline-none placeholder:text-muted-foreground disabled:opacity-50"
                />
              </div>
              {fieldErrors.content && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {fieldErrors.content}
                </p>
              )}
            </div>
            )
          ) : (
            <div>
              <label htmlFor="item-create-url" className={CREATE_LABEL_CLASSES}>
                URL
              </label>
              <div className="relative">
                <LinkIcon
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="item-create-url"
                  inputMode="url"
                  value={fields.url}
                  onChange={(event) => handleFieldChange("url", event.target.value)}
                  disabled={saving}
                  aria-invalid={fieldErrors.url ? true : undefined}
                  placeholder="https://example.com"
                  className="pl-9"
                />
              </div>
              {fieldErrors.url && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {fieldErrors.url}
                </p>
              )}
            </div>
          )}

          {showsLanguageField(itemType) && (
            <div className="sm:max-w-[calc(50%-0.5rem)]">
              <label htmlFor="item-create-language" className={CREATE_LABEL_CLASSES}>
                Language <span className="normal-case">(optional)</span>
              </label>
              <Input
                id="item-create-language"
                value={fields.language}
                onChange={(event) => handleFieldChange("language", event.target.value)}
                disabled={saving}
                placeholder="typescript"
              />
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
          </div>

          <div className="flex flex-col-reverse gap-2 border-t px-6 py-3.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={closeCreate}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={createDisabled}
              onClick={handleCreate}
              className="bg-gradient-to-r from-violet-600 to-purple-500 font-semibold text-white hover:brightness-110"
            >
              {saving ? "Creating…" : "Create item"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </ItemCreateContext.Provider>
  );
}

/**
 * Opens the shared create dialog. Render anywhere inside `DashboardShell`
 * (dashboard pages, item list pages, headers) — the provider above owns the
 * dialog state, so buttons stay thin client components.
 */
export function ItemCreateButton({
  defaultType,
  className,
  children,
}: {
  defaultType?: CreateItemTypeName;
  className?: string;
  children?: ReactNode;
}) {
  const { openCreate } = useItemCreate();
  return (
    <Button type="button" className={className} onClick={() => openCreate(defaultType)}>
      {children ?? (
        <>
          <Plus aria-hidden="true" />
          New item
        </>
      )}
    </Button>
  );
}
