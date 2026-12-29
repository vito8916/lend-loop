"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { useAction } from "@/hooks/use-action"
import { useTransientState } from "@/hooks/use-transient-state"

type ConfirmProps = {
  label: string
  title: string
  description: string
  success: string
  onConfirm: () => Promise<unknown>
}

/** Use this directly when something else opens it, such as a menu item. */
export function ConfirmDialog({
  label,
  title,
  description,
  success,
  onConfirm,
  open,
  onOpenChange,
}: ConfirmProps & {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { pending, run } = useAction()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              await run(onConfirm, success)
              onOpenChange(false)
            }}
          >
            {label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function ConfirmButton(props: ConfirmProps) {
  const [open, setOpen] = useTransientState(false)
  return (
    <>
      <Button variant="destructive" size="sm" onClick={() => setOpen(true)}>
        {props.label}
      </Button>
      <ConfirmDialog {...props} open={open} onOpenChange={setOpen} />
    </>
  )
}
