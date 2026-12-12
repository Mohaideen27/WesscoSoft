import React, { useState } from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

interface CollapsibleSectionProps {
  title: string
  subtitle?: string
  defaultOpen?: boolean
  headerBadge?: React.ReactNode
  children: React.ReactNode
}

export function CollapsibleSection({
  title,
  subtitle,
  defaultOpen = true,
  headerBadge,
  children,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <CollapsibleTrigger
              className="flex flex-1 cursor-pointer items-center gap-2 text-left"
              aria-expanded={open}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
                {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
              </span>
              <div>
                <CardTitle className="text-base font-semibold">{title}</CardTitle>
                {subtitle && (
                  <p className="text-xs text-muted-foreground">{subtitle}</p>
                )}
              </div>
            </CollapsibleTrigger>
            {headerBadge && <div className="shrink-0">{headerBadge}</div>}
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-0">{children}</CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
