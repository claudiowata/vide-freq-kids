"use client"

import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function passwordToggleLabel(visible: boolean): "Mostrar senha" | "Ocultar senha" {
  return visible ? "Ocultar senha" : "Mostrar senha"
}

export function PasswordField({
  id,
  label,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type"> & { label: string }) {
  const [visible, setVisible] = useState(false)
  const toggleLabel = passwordToggleLabel(visible)

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} type={visible ? "text" : "password"} className="pr-12" {...props} />
        <button
          type="button"
          className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40"
          aria-label={toggleLabel}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-5" />
          ) : (
            <Eye aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>
    </div>
  )
}
