"use client";

import { Toaster as Sonner } from "sonner";

function Toaster({ ...props }: React.ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      data-slot="toaster"
      theme="dark"
      position="bottom-right"
      toastOptions={{
        style: {
          background: "var(--background)",
          borderColor: "var(--border)",
          color: "var(--foreground)",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
