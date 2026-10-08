"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { FolderPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createCollection as createCollectionAction } from "@/actions/collections";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { logger } from "@/lib/logger";

interface CollectionCreateContextValue {
  openCreate: () => void;
  closeCreate: () => void;
}

const CollectionCreateContext =
  createContext<CollectionCreateContextValue | null>(null);

export function useCollectionCreate(): CollectionCreateContextValue {
  const value = useContext(CollectionCreateContext);
  if (!value)
    throw new Error(
      "useCollectionCreate must be used inside CollectionCreateProvider",
    );
  return value;
}

interface CreateFields {
  name: string;
  description: string;
}

const EMPTY_CREATE_FIELDS: CreateFields = {
  name: "",
  description: "",
};

const CREATE_LABEL_CLASSES =
  "mb-1.5 block text-xs font-medium tracking-wide text-muted-foreground uppercase";

const CREATE_TEXTAREA_CLASSES =
  "flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

export function CollectionCreateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fields, setFields] = useState<CreateFields>(EMPTY_CREATE_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openCreate = useCallback(() => {
    setFields(EMPTY_CREATE_FIELDS);
    setFieldErrors({});
    setSaveError(null);
    setOpen(true);
  }, []);

  const closeCreate = useCallback(() => {
    if (saving) return;
    setOpen(false);
  }, [saving]);

  const handleFieldChange = useCallback(
    (field: keyof CreateFields, value: string) => {
      setFields((current) => ({ ...current, [field]: value }));
    },
    [],
  );

  const handleCreate = useCallback(() => {
    if (saving) return;
    // Client-side check mirrors the server schema so mistakes surface
    // instantly — Zod in the action stays the source of truth.
    if (fields.name.trim() === "") {
      setFieldErrors({ name: "Name is required" });
      return;
    }
    setFieldErrors({});

    setSaving(true);
    setSaveError(null);
    void (async () => {
      try {
        const result = await createCollectionAction({
          name: fields.name.trim(),
          description: fields.description,
        });
        if (result.success) {
          toast.success("Collection created");
          setOpen(false);
          router.refresh();
        } else {
          setSaveError(result.error ?? "Couldn't create collection");
        }
      } catch (error) {
        logger.error("Collection create failed", error);
        setSaveError("Couldn't create collection");
      } finally {
        setSaving(false);
      }
    })();
  }, [fields, router, saving]);

  const createDisabled = fields.name.trim() === "" || saving;

  return (
    <CollectionCreateContext.Provider value={{ openCreate, closeCreate }}>
      {children}
      <Dialog
        open={open}
        onOpenChange={(nextOpen: boolean) => {
          if (!nextOpen) closeCreate();
        }}
      >
        <DialogContent
          aria-label="New collection"
          className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md"
        >
          <div className="flex items-center gap-3 border-b px-6 py-4 pr-12">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/10 text-violet-400"
            >
              <FolderPlus className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle>New collection</DialogTitle>
              <DialogDescription className="truncate">
                Organize items into a collection.
              </DialogDescription>
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
            <div>
              <label htmlFor="collection-create-name" className={CREATE_LABEL_CLASSES}>
                Name
              </label>
              <Input
                id="collection-create-name"
                autoFocus
                value={fields.name}
                onChange={(event) =>
                  handleFieldChange("name", event.target.value)
                }
                disabled={saving}
                aria-invalid={fieldErrors.name ? true : undefined}
                placeholder="Give it a memorable name"
              />
              {fieldErrors.name && (
                <p role="alert" className="mt-1 text-xs text-red-400">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="collection-create-description"
                className={CREATE_LABEL_CLASSES}
              >
                Description <span className="normal-case">(optional)</span>
              </label>
              <textarea
                id="collection-create-description"
                rows={3}
                value={fields.description}
                onChange={(event) =>
                  handleFieldChange("description", event.target.value)
                }
                disabled={saving}
                placeholder="What is this collection for?"
                className={CREATE_TEXTAREA_CLASSES}
              />
            </div>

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
              {saving ? "Creating…" : "Create collection"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </CollectionCreateContext.Provider>
  );
}

/**
 * Opens the shared create dialog. Render anywhere inside `DashboardShell`
 * (top bar, dashboard pages, collection pages) — the provider above owns the
 * dialog state, so buttons stay thin client components.
 */
export function CollectionCreateButton({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const { openCreate } = useCollectionCreate();
  return (
    <Button type="button" className={className} onClick={openCreate}>
      {children ?? (
        <>
          <FolderPlus aria-hidden="true" />
          New collection
        </>
      )}
    </Button>
  );
}
