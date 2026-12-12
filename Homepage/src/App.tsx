import { useCallback, useState } from "react"
import { Loader2, Plus, RefreshCw } from "lucide-react"
import { AppShell } from "@/components/layout/AppShell"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AppDatabaseProvider, useAppDatabase } from "@/context/AppDatabaseContext"
import {
  clearAuthSession,
  loadAuthSession,
  logoutWithApi,
  type AuthSession,
} from "@/lib/auth"
import { DashboardPage } from "@/pages/DashboardPage"
import { ExpenseListPage } from "@/pages/ExpenseListPage"
import { ExpensePage } from "@/pages/ExpensePage"
import { LoginPage } from "@/pages/LoginPage"
import { LogoutPage } from "@/pages/LogoutPage"
import {
  ManufactureProductDetailPage,
  type DetailViewMode,
} from "@/pages/ManufactureProductDetailPage"
import { ManufactureProductListPage } from "@/pages/ManufactureProductListPage"
import { ManufacturedProductPage } from "@/pages/ManufacturedProductPage"
import { PriceListPage } from "@/pages/PriceListPage"
import { PurchasePage } from "@/pages/PurchasePage"
import { SummaryDownloadPage } from "@/pages/SummaryDownloadPage"
import type { PageId } from "@/types/asm"

const PAGE_META: Record<PageId, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Combined analytics for manufactured products, raw purchases, and expenses.",
  },
  "price-list": {
    title: "Price List",
    subtitle: "Latest raw material purchase prices filtered by month and product.",
  },
  "manufacture-product-list": {
    title: "Manufacture Product List",
    subtitle: "Latest batch cost per KG and manufacturing dates.",
  },
  "expense-list": {
    title: "Expense List",
    subtitle: "Latest expense entries filtered by month and category.",
  },
  purchase: {
    title: "Purchase",
    subtitle: "Record raw material purchases and monitor rate hikes.",
  },
  "manufactured-product": {
    title: "Manufactured Product",
    subtitle: "Record production batches, cost per KG, and profit margins.",
  },
  expense: {
    title: "Expense",
    subtitle: "Record operational expenses and manage expense categories.",
  },
  "manufacture-product-detail": {
    title: "Manufacture Product Detail",
    subtitle: "Define recipes, raw material proportions, roasting, milling, and wastage.",
  },
  "summary-download": {
    title: "Summary Download",
    subtitle: "Export tabular CSV or printable PDF reports for any page and period.",
  },
  logout: {
    title: "Logout",
    subtitle: "Review your session and sign out of ASM Food Product.",
  },
}

function AuthenticatedApp({
  session,
  onLogout,
}: {
  session: AuthSession
  onLogout: () => Promise<void>
}) {
  const { loading, error, reload, resetToSampleData } = useAppDatabase()
  const [currentPage, setCurrentPage] = useState<PageId>("dashboard")
  const [detailViewMode, setDetailViewMode] = useState<DetailViewMode>({
    type: "list",
  })

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page)
    if (page === "manufacture-product-detail") {
      setDetailViewMode({ type: "list" })
    }
  }

  const meta = PAGE_META[currentPage]

  const pageActions =
    currentPage === "manufacture-product-detail" && detailViewMode.type === "list" ? (
      <Button
        type="button"
        className="gap-1.5 bg-emerald-700 hover:bg-emerald-800"
        onClick={() => setDetailViewMode({ type: "form" })}
      >
        <Plus className="size-4" />
        Add
      </Button>
    ) : undefined

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      pageActions={pageActions}
      username={session.username}
      onResetSampleData={resetToSampleData}
    >
      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="size-7 animate-spin text-emerald-700" />
          <p className="text-sm">Loading dynamic data from Django REST API...</p>
        </div>
      ) : error ? (
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle>Unable to reach Django REST backend</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button type="button" onClick={() => void reload()} className="gap-1.5">
              <RefreshCw className="size-4" />
              Retry
            </Button>
            <Button type="button" variant="outline" onClick={() => void onLogout()}>
              Back to Login
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {currentPage === "dashboard" && <DashboardPage />}
          {currentPage === "price-list" && <PriceListPage />}
          {currentPage === "manufacture-product-list" && (
            <ManufactureProductListPage />
          )}
          {currentPage === "expense-list" && <ExpenseListPage />}
          {currentPage === "purchase" && <PurchasePage />}
          {currentPage === "manufactured-product" && <ManufacturedProductPage />}
          {currentPage === "expense" && <ExpensePage />}
          {currentPage === "manufacture-product-detail" && (
            <ManufactureProductDetailPage
              viewMode={detailViewMode}
              onChangeViewMode={setDetailViewMode}
            />
          )}
          {currentPage === "summary-download" && <SummaryDownloadPage />}
          {currentPage === "logout" && (
            <LogoutPage
              session={session}
              onConfirmLogout={onLogout}
              onCancel={() => handleNavigate("dashboard")}
            />
          )}
        </>
      )}
    </AppShell>
  )
}

function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadAuthSession(),
  )
  const [justLoggedOut, setJustLoggedOut] = useState(false)

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession)
    setJustLoggedOut(false)
  }

  const handleLogout = useCallback(async () => {
    await logoutWithApi(session?.token ?? null)
    setSession(null)
    setJustLoggedOut(true)
  }, [session])

  const handleUnauthorized = useCallback(() => {
    clearAuthSession()
    setSession(null)
  }, [])

  if (!session) {
    return (
      <LoginPage
        justLoggedOut={justLoggedOut}
        onLoginSuccess={handleLoginSuccess}
      />
    )
  }

  return (
    <AppDatabaseProvider token={session.token} onUnauthorized={handleUnauthorized}>
      <AuthenticatedApp session={session} onLogout={handleLogout} />
    </AppDatabaseProvider>
  )
}

export default App
