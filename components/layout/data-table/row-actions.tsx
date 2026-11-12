"use client"

import { formatDateField } from "@/lib/date-format"

import { useRef, useState, type ReactNode } from "react"
import { type Row } from "@tanstack/react-table"
import {
  Eye,
  GraduationCap,
  KeyRound,
  MoreHorizontal,
  Mail,
  MessageSquare,
  Pencil,
} from "lucide-react"
import { DisplayValue, isMissingValue } from "@/components/ui/display-value"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { RecordSheet } from "@/components/workspace/record-sheet"
import { PersonDetails } from "@/components/workspace/person-details"
import { ChangePasswordDialog } from "@/components/workspace/change-password-dialog"
import { ParentMessageButtons } from "@/components/workspace/parent-message-buttons"
import { emergencyFields } from "@/lib/emergency-contact"
import type { Person } from "@/lib/workspace"

export function RowActions<TData>({
  row,
  onEdit,
  details,
  extraView,
  contactActions = false,
}: {
  contactActions?: boolean
  row: Row<TData>
  onEdit?: (item: TData) => void
  details?: ReactNode
  extraView?: { label: string; title: string; content: ReactNode }
}) {
  const [extraOpen, setExtraOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pendingAction = useRef<(() => void) | null>(null)
  const cells = row.getAllCells().filter((cell) => cell.column.accessorFn)
  const name = String(cells[0]?.getValue() ?? "record")
  const person = row.original as Partial<Person>

  const renderMenu = (openMessage?: (channel: "email" | "sms") => void) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon-lg"
          aria-label={`Open actions for ${name}`}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-40"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          triggerRef.current?.focus()
          pendingAction.current?.()
          pendingAction.current = null
        }}
      >
        <DropdownMenuItem
          onSelect={() => {
            pendingAction.current = () => setDetailsOpen(true)
          }}
        >
          <Eye /> View details
        </DropdownMenuItem>
        {extraView && (
          <DropdownMenuItem
            onSelect={() => {
              pendingAction.current = () => setExtraOpen(true)
            }}
          >
            <GraduationCap />
            {extraView.label}
          </DropdownMenuItem>
        )}
        {onEdit && (
          <DropdownMenuItem
            onSelect={() => {
              pendingAction.current = () => onEdit(row.original)
            }}
          >
            <Pencil /> Edit details
          </DropdownMenuItem>
        )}
        {onEdit && person.profile && person.role && (
          <DropdownMenuItem
            onSelect={() => {
              pendingAction.current = () => setPasswordOpen(true)
            }}
          >
            <KeyRound /> Change password
          </DropdownMenuItem>
        )}
        {openMessage && (
          <>
            <DropdownMenuItem
              disabled={!person.emergencyContact?.mother_email}
              onSelect={() => {
                pendingAction.current = () => openMessage("email")
              }}
            >
              <Mail /> Send email
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!person.emergencyContact?.mother_phone_number}
              onSelect={() => {
                pendingAction.current = () => openMessage("sms")
              }}
            >
              <MessageSquare /> Send text message
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <>
      {contactActions && person.role === 5 && person.emergencyContact ? (
        <ParentMessageButtons
          student={person as Person}
          renderTrigger={renderMenu}
        />
      ) : (
        renderMenu()
      )}
      {extraOpen && extraView && (
        <RecordSheet
          title={extraView.title}
          description="Review the advisory classes, students, and reports."
          onClose={() => setExtraOpen(false)}
        >
          {extraView.content}
        </RecordSheet>
      )}
      {passwordOpen && (
        <ChangePasswordDialog
          person={person as Person}
          onClose={() => setPasswordOpen(false)}
        />
      )}
      {detailsOpen && (
        <RecordSheet
          title="Record details"
          description="Review the information saved for this record."
          onClose={() => setDetailsOpen(false)}
        >
          {person.role && person.email && (
            <PersonDetails person={person as Person} />
          )}
          <dl className="grid gap-5 rounded-xl border p-6 sm:grid-cols-2">
            {cells.map((cell) => (
              <div key={cell.id} className="grid gap-1">
                <dt className="text-xs text-muted-foreground">
                  {typeof cell.column.columnDef.header === "string"
                    ? cell.column.columnDef.header
                    : cell.column.id}
                </dt>
                <dd className="text-sm break-words whitespace-pre-wrap">
                  {cell.column.id === "status" &&
                  !isMissingValue(cell.getValue()) ? (
                    <Badge variant={person.active ? "default" : "secondary"}>
                      <DisplayValue
                        value={formatDateField(cell.column.id, cell.getValue())}
                      />
                    </Badge>
                  ) : (
                    <DisplayValue
                      value={formatDateField(cell.column.id, cell.getValue())}
                    />
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {details}
          {person.role === 5 && person.emergencyContact && person.profile && (
            <ParentMessageButtons student={person as Person} />
          )}
          {person.role === 5 && person.emergencyContact && !person.profile && (
            <>
              <h3 className="mb-3 font-semibold">Emergency contact</h3>
              <dl className="mb-5 grid gap-3 sm:grid-cols-2">
                {emergencyFields.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-sm break-words">
                      <DisplayValue value={person.emergencyContact?.[key]} />
                    </dd>
                  </div>
                ))}
              </dl>
              <ParentMessageButtons student={person as Person} />
            </>
          )}
        </RecordSheet>
      )}
    </>
  )
}
