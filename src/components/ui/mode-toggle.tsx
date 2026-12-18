"use client"

import * as React from "react"
import { Check, Moon, Sun, Monitor } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ModeToggle() {
  const { setTheme, theme } = useTheme()
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  const activeTheme = mounted ? theme : undefined
  const themeLabel = activeTheme === "system" || !activeTheme ? "System" : activeTheme === "dark" ? "Dark" : "Light"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label={`Change theme. Current theme: ${themeLabel}`}
            title={`Theme: ${themeLabel}`}
            className="group relative overflow-hidden rounded-full transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md hover:shadow-primary/15 active:translate-y-0 active:scale-95"
          />
        }
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-primary/0 transition-colors duration-300 group-hover:bg-primary/10"
        />
        <Sun className="relative h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all duration-500 ease-out group-hover:rotate-45 group-hover:scale-110 dark:scale-0 dark:-rotate-90" />

        <Moon className="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all duration-500 ease-out group-hover:-rotate-12 group-hover:scale-110 dark:scale-100 dark:rotate-0" />

        <span className="sr-only">Toggle theme</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-36 rounded-xl p-1.5 shadow-lg shadow-black/5">
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className="group/item gap-2 rounded-lg transition-colors duration-200"
        >
          <Sun className="size-4 text-amber-500 transition-transform duration-300 group-hover/item:rotate-45" />
          Light
          {activeTheme === "light" && <Check className="ml-auto size-4 text-primary" />}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className="group/item gap-2 rounded-lg transition-colors duration-200"
        >
          <Moon className="size-4 text-indigo-500 transition-transform duration-300 group-hover/item:-rotate-12" />
          Dark
          {activeTheme === "dark" && <Check className="ml-auto size-4 text-primary" />}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className="group/item gap-2 rounded-lg transition-colors duration-200"
        >
          <Monitor className="size-4 text-muted-foreground transition-transform duration-300 group-hover/item:scale-110" />
          System
          {activeTheme === "system" && <Check className="ml-auto size-4 text-primary" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
