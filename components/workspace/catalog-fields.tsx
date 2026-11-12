"use client"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import { Field, control } from "@/components/workspace/field"
import { type CatalogItem, type WorkspaceData } from "@/lib/workspace"
export function CatalogFields({
  catalogItem,
  data,
  module,
}: {
  catalogItem: CatalogItem | null
  data: WorkspaceData
  module: string
}) {
  const parentItems =
    module === "year-levels"
      ? data.catalog.schoolLevels
      : data.catalog.yearLevels
  return (
    <>
      <Field label="Name">
        <input
          className={control}
          name="name"
          maxLength={80}
          required
          defaultValue={catalogItem?.name}
        />
      </Field>
      {["year-levels", "sections"].includes(module) ? (
        <Field label={module === "year-levels" ? "School level" : "Year level"}>
          <SearchDropdown
            name="parent_id"
            required
            defaultValue={catalogItem?.parent_id || ""}
            placeholder="Select a parent level"
            searchPlaceholder="Search parent levels..."
            options={parentItems
              .filter((p) => p.active || p.id === catalogItem?.parent_id)
              .map((p) => ({
                value: p.id,
                label:
                  (module === "sections"
                    ? (data.catalog.schoolLevels.find(
                        (s) => s.id === p.parent_id
                      )?.name || "") + " / "
                    : "") + p.name,
              }))}
          />
        </Field>
      ) : (
        <input type="hidden" name="parent_id" value="" />
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="active"
          defaultChecked={catalogItem?.active ?? true}
        />{" "}
        Active (uncheck to archive)
      </label>
      <p className="text-xs text-muted-foreground">
        Archived entries are unavailable for new selections. Existing records
        retain their saved labels.
      </p>
    </>
  )
}
