import { useState } from "react"
import { ArrowLeft, LogOut, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { AuthSession } from "@/lib/auth"

interface LogoutPageProps {
  session: AuthSession
  onConfirmLogout: () => Promise<void>
  onCancel: () => void
}

export function LogoutPage({
  session,
  onConfirmLogout,
  onCancel,
}: LogoutPageProps) {
  const [loggingOut, setLoggingOut] = useState(false)
  const formattedLoginTime = new Date(session.loggedInAt).toLocaleString("en-IN")

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await onConfirmLogout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg py-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              <LogOut className="size-5" />
            </div>
            <div>
              <CardTitle>Customer Logout</CardTitle>
              <CardDescription>
                End your current ASM Food Product session.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2 rounded-lg border bg-muted/25 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Signed in user</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="size-4 text-emerald-600" />
                {session.username}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Session started</span>
              <span>{formattedLoginTime}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Backend storage</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                Preserved in Django database
              </span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Logging out invalidates your API token and ends your current session. All saved purchases, manufactured products, batches, and expenses remain safely persisted in the Django REST backend.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={loggingOut}
              onClick={onCancel}
            >
              <ArrowLeft className="mr-1.5 size-4" />
              Return to Dashboard
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="gap-1.5"
            >
              <LogOut className="size-4" />
              {loggingOut ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
