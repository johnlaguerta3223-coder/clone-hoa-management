"use client"

import { useState } from "react"
import type { Incident } from "@/lib/workspace"
import { RecordDialog } from "@/components/workspace/record-dialog"
import { Button } from "@/components/ui/button"

export function ReportPicture({ report }: { report: Incident }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  return report.picture ? (
    <>
      <Button
        type="button"
        variant="link"
        onClick={() => {
          setFailed(false)
          setOpen(true)
        }}
      >
        View picture
      </Button>
      {open && (
        <RecordDialog
          description="View the picture attached to this incident report."
          title="Report picture"
          onClose={() => setOpen(false)}
        >
          {failed ? (
            <p role="alert">Unable to load the report picture.</p>
          ) : (
            // The protected picture endpoint needs the current session cookie directly.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/reports/${encodeURIComponent(report.id)}/picture`}
              alt="Picture attached to the incident report"
              className="h-auto max-h-[65dvh] w-full object-contain"
              onError={() => setFailed(true)}
            />
          )}
        </RecordDialog>
      )}
    </>
  ) : (
    <span className="text-muted-foreground">No picture</span>
  )
}
