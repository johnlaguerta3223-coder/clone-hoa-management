"use client"

import { formatDateField } from "@/lib/date-format"
import { DataTableSkeleton } from "@/components/layout/data-table/datatable-skeleton"

import { DisplayValue } from "@/components/ui/display-value"
import { useId, useState, type ReactNode } from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Filter,
  SlidersHorizontal,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { HeaderIcon } from "@/components/layout/data-table/header-icon"
import { SearchDropdown } from "@/components/ui/search-dropdown"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"

export function DataTable<TData>({
  columns,
  data,
  label = "records",
  emptyMessage = "No matching records.",
  pageSize = 10,
  toolbarActions,
  onRowClick,
  loading = false,
}: {
  columns: ColumnDef<TData>[]
  data: TData[]
  label?: string
  emptyMessage?: string
  pageSize?: number
  toolbarActions?: ReactNode
  onRowClick?: (row: TData) => void
  loading?: boolean
}) {
  const pageSizeId = useId()
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [globalFilter, setGlobalFilter] = useState("")
  const [showColumnFilters, setShowColumnFilters] = useState(false)
  // TanStack exposes mutable table APIs; keep this component outside compiler memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    defaultColumn: {
      cell: ({ getValue, column }) => (
          <DisplayValue value={formatDateField(column.id, getValue())} />
        ),
    },
    data,
    columns,
    state: { sorting, columnFilters, columnVisibility, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    initialState: { pagination: { pageSize } },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })
  const count = table.getFilteredRowModel().rows.length
  const hasFilterableColumns = table
    .getAllLeafColumns()
    .some((column) => column.getCanFilter())
  const pagination = table.getState().pagination
  const pageSizes = [
    ...new Set([5, 10, 20, 30, 50, 100, pagination.pageSize]),
  ].sort((a, b) => a - b)
  if (loading) {
    return <DataTableSkeleton columns={Math.max(1, columns.length)} />
  }
  return (
    <div className="grid min-w-0 gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="h-9 w-full sm:max-w-sm"
          aria-label={`Search ${label}`}
          placeholder={`Search ${label}…`}
          value={globalFilter}
          onChange={(event) => setGlobalFilter(event.target.value)}
        />
        {(globalFilter || columnFilters.length > 0) && (
          <Button
            variant="ghost"
            onClick={() => {
              setGlobalFilter("")
              setColumnFilters([])
            }}
          >
            Clear filters
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {hasFilterableColumns && (
            <Button
              type="button"
              variant={
                showColumnFilters || columnFilters.length > 0
                  ? "secondary"
                  : "outline"
              }
              className="hidden h-9 sm:inline-flex"
              aria-expanded={showColumnFilters}
              onClick={() => setShowColumnFilters((prev) => !prev)}
            >
              <Filter />
              <span>Filters</span>
              {columnFilters.length > 0 && (
                <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] leading-none font-medium text-primary">
                  {columnFilters.length}
                </span>
              )}
              <ChevronDown
                className={`size-3.5 transition-transform duration-200 ${
                  showColumnFilters ? "rotate-180" : ""
                }`}
              />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-9">
                <SlidersHorizontal /> Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {table
                .getAllLeafColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    disabled={
                      column.getIsVisible() &&
                      table.getVisibleLeafColumns().length === 1
                    }
                    onCheckedChange={(value) =>
                      column.toggleVisibility(value === true)
                    }
                  >
                    {typeof column.columnDef.header === "string"
                      ? column.columnDef.header
                      : column.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {toolbarActions}
        </div>
      </div>
      <div className="grid min-w-0 gap-3 sm:hidden">
        <details className="rounded-md border bg-card p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Sort and filter columns
          </summary>
          <div className="mt-3 grid gap-3">
            {table
              .getFlatHeaders()
              .filter(
                (header) =>
                  !header.isPlaceholder &&
                  !header.subHeaders.length &&
                  header.column.getIsVisible()
              )
              .map((header) => (
                <div key={header.id} className="grid min-w-0 gap-2">
                  {header.column.getCanSort() && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs justify-start text-left whitespace-normal"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <HeaderIcon label={header.column.columnDef.header} />
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {header.column.getIsSorted() === "asc" ? (
                        <ArrowUp className="size-4" aria-label="Ascending" />
                      ) : header.column.getIsSorted() === "desc" ? (
                        <ArrowDown className="size-4" aria-label="Descending" />
                      ) : (
                        <ArrowUpDown className="size-4" aria-label="Not sorted" />
                      )}
                    </Button>
                  )}
                  {header.column.getCanFilter() && (
                    <Input
                      className="min-w-0"
                      aria-label={`Filter ${typeof header.column.columnDef.header === "string" ? header.column.columnDef.header : header.column.id}`}
                      placeholder={`Filter ${typeof header.column.columnDef.header === "string" ? header.column.columnDef.header : header.column.id}…`}
                      value={String(header.column.getFilterValue() ?? "")}
                      onChange={(event) =>
                        header.column.setFilterValue(event.target.value)
                      }
                    />
                  )}
                </div>
              ))}
          </div>
        </details>
        {table.getRowModel().rows.length ? (
          <ul aria-label={label} className="grid min-w-0 gap-3">
            {table.getRowModel().rows.map((row) => (
              <li
                key={row.id}
                onClick={(event) => {
                  if (!onRowClick) return
                  const target = event.target as HTMLElement | null
                  if (
                    target?.closest(
                      'button, a, input, select, textarea, [role="menuitem"], [data-slot="dropdown-menu-trigger"]'
                    )
                  ) {
                    return
                  }
                  onRowClick(row.original)
                }}
                className={`min-w-0 rounded-lg border bg-card p-4 shadow-sm ${
                  onRowClick ? "cursor-pointer transition-colors hover:bg-muted/50" : ""
                }`}
              >
                <dl className="divide-y">
                  {row.getVisibleCells().map((cell) => {
                    const header = table
                      .getFlatHeaders()
                      .find((item) => item.column.id === cell.column.id)
                    return (
                      <div
                        key={cell.id}
                        className="grid min-w-0 gap-1.5 py-3 first:pt-0 last:pb-0"
                      >
                        <dt className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                          <HeaderIcon label={cell.column.columnDef.header} />
                          {header
                            ? flexRender(
                                cell.column.columnDef.header,
                                header.getContext()
                              )
                            : cell.column.id}
                        </dt>
                        <dd className="min-w-0 text-sm [overflow-wrap:anywhere] whitespace-normal [&>*]:max-w-full">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </div>
      <div className="hidden overflow-hidden rounded-md border bg-card sm:block">
        <Table aria-label={label}>
          <TableHeader className="bg-muted/50">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={
                      header.column.id === "actions"
                        ? "sticky right-0 z-20 w-28 min-w-28 bg-muted shadow-[-1px_0_0_var(--border)]"
                        : undefined
                    }
                    aria-sort={
                      header.column.getIsSorted() === "asc"
                        ? "ascending"
                        : header.column.getIsSorted() === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {header.isPlaceholder ? null : (
                      <div className="grid gap-2 py-2">
                        {header.column.getCanSort() ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="-ml-2 w-fit text-xs justify-start"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            <HeaderIcon
                              label={header.column.columnDef.header}
                            />
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {header.column.getIsSorted() === "asc" ? (
                              <ArrowUp className="size-3.5" />
                            ) : header.column.getIsSorted() === "desc" ? (
                              <ArrowDown className="size-3.5" />
                            ) : (
                              <ArrowUpDown className="size-3.5" />
                            )}
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-2">
                            <HeaderIcon
                              label={header.column.columnDef.header}
                            />
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                          </span>
                        )}
                        {showColumnFilters && header.column.getCanFilter() && (
                          <Input
                            className="h-10 min-w-28 text-xs"
                            aria-label={`Filter ${typeof header.column.columnDef.header === "string" ? header.column.columnDef.header : header.column.id}`}
                            placeholder="Filter…"
                            value={String(header.column.getFilterValue() ?? "")}
                            onChange={(event) =>
                              header.column.setFilterValue(event.target.value)
                            }
                          />
                        )}
                      </div>
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={(event) => {
                    if (!onRowClick) return
                    const target = event.target as HTMLElement | null
                    if (
                      target?.closest(
                        'button, a, input, select, textarea, [role="menuitem"], [data-slot="dropdown-menu-trigger"]'
                      )
                    ) {
                      return
                    }
                    onRowClick(row.original)
                  }}
                  className={onRowClick ? "cursor-pointer" : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      onClick={
                        cell.column.id === "actions"
                          ? (event) => event.stopPropagation()
                          : undefined
                      }
                      className={
                        cell.column.id === "actions"
                          ? "sticky right-0 z-10 w-28 min-w-28 bg-card shadow-[-1px_0_0_var(--border)]"
                          : undefined
                      }
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="h-28 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor={pageSizeId}>Rows per page</label>
            <SearchDropdown
              id={pageSizeId}
              value={String(pagination.pageSize)}
              onValueChange={(value) => table.setPageSize(Number(value))}
              options={pageSizes.map(String)}
              searchPlaceholder="Search page sizes..."
              className="w-28"
            />
          </div>
          <p role="status" className="text-muted-foreground">
            {count ? pagination.pageIndex * pagination.pageSize + 1 : 0}–
            {Math.min((pagination.pageIndex + 1) * pagination.pageSize, count)}{" "}
            of {count} {label}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Page {count ? pagination.pageIndex + 1 : 0} of{" "}
            {table.getPageCount()}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="First page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.setPageIndex(0)}
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Last page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            >
              <ChevronsRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
