"use client"

import {
  useTable,
  type ColumnDef,
  type Header,
  type RowData,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  SearchIcon,
  Settings2Icon,
} from "lucide-react"

import { FacetedFilter } from "@/components/data-table/faceted-filter"
import { features, type Features } from "@/components/data-table/features"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

/** A stable reference, so that loading doesn't rebuild the row model. */
const NO_ROWS: never[] = []
const SKELETON_ROWS = [0, 1, 2, 3, 4]

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const

function SortableHeader<TData extends RowData>({
  header,
}: {
  header: Header<Features, TData>
}) {
  const label = String(header.column.columnDef.header)
  if (!header.column.getCanSort()) return label
  const sorted = header.column.getIsSorted()
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2.5"
      onClick={() => header.column.toggleSorting(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUpIcon data-icon="inline-end" />
      ) : sorted === "desc" ? (
        <ArrowDownIcon data-icon="inline-end" />
      ) : (
        <ChevronsUpDownIcon data-icon="inline-end" />
      )}
    </Button>
  )
}

/**
 * Searchable, sortable and filterable table. It works on the rows it is given,
 * so counts and results cover the loaded data only. Every column needs a text
 * `header`; columns that shouldn't be hidden set `enableHiding: false`.
 */
export function DataTable<TData extends RowData & { id: string }>({
  columns,
  data,
  searchLabel,
}: {
  columns: ColumnDef<Features, TData>[]
  /** Leave undefined while loading, to show placeholder rows. */
  data: TData[] | undefined
  searchLabel: string
}) {
  const table = useTable({
    features,
    columns,
    data: data ?? NO_ROWS,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    defaultColumn: { filterFn: "arrHas" },
  })
  const { columnFilters, globalFilter, pagination } = table.state
  const loading = !data
  const isFiltered = columnFilters.length > 0 || Boolean(globalFilter)
  const rows = table.getRowModel().rows
  const total = table.getFilteredRowModel().rows.length
  const allColumns = table.getAllLeafColumns()

  return (
    <div className="flex flex-col gap-4">
      <div
        inert={loading}
        className="flex flex-col items-start gap-2 sm:flex-row"
      >
        <div className="flex w-full flex-1 flex-wrap items-center gap-2">
          <InputGroup className="w-full sm:w-64">
            <InputGroupInput
              type="search"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={globalFilter ?? ""}
              onChange={(event) => table.setGlobalFilter(event.target.value)}
            />
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
          </InputGroup>
          {allColumns.map((column) => {
            const icon = column.columnDef.meta?.filter
            return (
              icon && (
                <FacetedFilter key={column.id} column={column} icon={icon} />
              )
            )
          })}
          {isFiltered && (
            <Button
              variant="ghost"
              onClick={() => {
                table.setGlobalFilter("")
                table.setColumnFilters([])
              }}
            >
              Reset
            </Button>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            <Settings2Icon data-icon="inline-start" />
            Columns
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {allColumns
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(visible) =>
                    column.toggleVisibility(visible)
                  }
                >
                  {String(column.columnDef.header)}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div inert={loading} className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <TableHead
                      key={header.id}
                      className={header.column.columnDef.meta?.className}
                      aria-sort={sorted ? ARIA_SORT[sorted] : undefined}
                    >
                      <SortableHeader header={header} />
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cell.column.columnDef.meta?.className}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {loading &&
              SKELETON_ROWS.map((row) => (
                <TableRow key={row}>
                  {allColumns.map(({ id, columnDef: { meta } }) => (
                    <TableCell key={id} className={meta?.className}>
                      {meta?.skeleton ?? (
                        <Skeleton className="my-0.5 h-4 w-20" />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={table.getVisibleLeafColumns().length}
                  className="h-24 text-center text-muted-foreground"
                >
                  Nothing matches your search and filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p role="status">
          {loading
            ? "Loading…"
            : `${total} ${total === 1 ? "result" : "results"}`}
        </p>
        {table.getPageCount() > 1 && (
          <div className="flex items-center gap-2">
            <span>
              Page {pagination.pageIndex + 1} of {table.getPageCount()}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
