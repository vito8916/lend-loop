import type { Column, RowData } from "@tanstack/react-table"
import type { LucideIcon } from "lucide-react"

import type { Features } from "@/components/data-table/features"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

/** Multi-select filter. Its options and counts come from the column's data. */
export function FacetedFilter<TData extends RowData>({
  column,
  icon: Icon,
}: {
  column: Column<Features, TData>
  icon: LucideIcon
}) {
  const title = String(column.columnDef.header)
  const counts = column.getFacetedUniqueValues()
  const selected = (column.getFilterValue() as string[] | undefined) ?? []
  // Keep selected options listed even if other filters leave them at zero.
  const options = [...new Set<string>([...counts.keys(), ...selected])].sort()

  function toggle(option: string) {
    column.setFilterValue(
      selected.includes(option)
        ? selected.filter((value) => value !== option)
        : [...selected, option]
    )
  }

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <Icon data-icon="inline-start" />
        {title}
        {selected.length > 0 && (
          <Badge variant="secondary">
            {selected.length === 1 ? selected[0] : selected.length}
            <span className="sr-only"> selected</span>
          </Badge>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-0">
        <Command>
          <CommandInput placeholder={title} aria-label={`Search ${title}`} />
          <CommandList>
            <CommandEmpty>No matches.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const checked = selected.includes(option)
                return (
                  <CommandItem
                    key={option}
                    value={option}
                    data-checked={checked}
                    onSelect={() => toggle(option)}
                  >
                    {option}
                    {checked && <span className="sr-only">(selected)</span>}
                    <span className="text-muted-foreground tabular-nums">
                      {counts.get(option) ?? 0}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {selected.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => column.setFilterValue(undefined)}
                  >
                    Clear filter
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
