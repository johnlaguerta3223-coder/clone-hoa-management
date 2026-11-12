"use client"

import { useRef, useState } from "react"
import { Command } from "cmdk"
import { Check, ChevronsUpDown, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export type SearchDropdownOption = {
  value: string
  label: string
  disabled?: boolean
}

type SearchDropdownProps = {
  id?: string
  name?: string
  value?: string
  defaultValue?: string
  options: readonly (string | SearchDropdownOption)[]
  placeholder?: string
  searchPlaceholder?: string
  required?: boolean
  invalid?: boolean
  disabled?: boolean
  onValueChange?: (value: string) => void
  className?: string
}

export function SearchDropdown({
  id,
  name,
  value: controlledValue,
  defaultValue = "",
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Search options...",
  required = false,
  invalid = false,
  disabled = false,
  onValueChange,
  className,
}: SearchDropdownProps) {
  const [open, setOpen] = useState(false)
  const [internalValue, setInternalValue] = useState(defaultValue)
  const value = controlledValue ?? internalValue
  const items = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option
  )
  const selected = items.find((option) => option.value === value)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <div className={cn("relative", className)}>
      <input
        className="sr-only"
        name={name}
        value={value}
        onChange={() => undefined}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onInvalid={(event) => {
          event.preventDefault()
          triggerRef.current?.focus()
        }}
      />
      <Popover open={open && !disabled} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open && !disabled}
            aria-label={searchPlaceholder}
            aria-required={required}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            className={cn(
              "h-10 w-full justify-between border-input bg-input/20 px-2.5 text-xs font-normal dark:bg-input/30",
              !value && "text-muted-foreground",
              invalid &&
                "border-destructive/50 focus-visible:border-destructive focus-visible:ring-destructive/20"
            )}
          >
            <Search
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="flex-1 truncate text-left">
              {selected?.label || value || placeholder}
            </span>
            <ChevronsUpDown
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-48 gap-0 p-0"
        >
          <Command
            label={searchPlaceholder}
            defaultValue={value}
            className="overflow-hidden rounded-lg"
          >
            <div className="flex items-center gap-2 border-b px-3">
              <Search
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <Command.Input
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </div>
            <Command.List className="max-h-[min(16rem,var(--radix-popover-content-available-height))] overflow-y-auto p-1">
              <Command.Empty className="px-3 py-6 text-center text-xs text-muted-foreground">
                No option found.
              </Command.Empty>
              {items.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value || "__empty_option__"}
                  keywords={[option.label]}
                  disabled={option.disabled}
                  onSelect={() => {
                    setInternalValue(option.value)
                    onValueChange?.(option.value)
                    setOpen(false)
                  }}
                  className="relative flex min-h-8 cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs outline-none select-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                >
                  {option.label}
                  {option.value === value && (
                    <Check className="size-3.5 shrink-0" aria-hidden="true" />
                  )}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
