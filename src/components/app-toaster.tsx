"use client"

import { Toaster } from "sonner"

export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: {
          background: "#ffffff",
          color: "#3e145c",
          border: "1px solid rgba(104, 42, 134, 0.15)",
        },
      }}
    />
  )
}
