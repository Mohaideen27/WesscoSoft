import React, { useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Factory,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Receipt,
  RotateCcw,
  ShoppingCart,
  Tag,
  Wallet,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { PageId } from "@/types/asm"

interface NavItem {
  id: PageId
  label: string
  icon: React.ComponentType<{ className?: string }>
  group: "Overview" | "Operations" | "Reports"
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { id: "price-list", label: "Price List", icon: Tag, group: "Reports" },
  {
    id: "manufacture-product-list",
    label: "Manufacture Product List",
    icon: ClipboardList,
    group: "Reports",
  },
  { id: "expense-list", label: "Expense List", icon: Wallet, group: "Reports" },
  { id: "purchase", label: "Purchase", icon: ShoppingCart, group: "Operations" },
  {
    id: "manufactured-product",
    label: "Manufactured Product",
    icon: Factory,
    group: "Operations",
  },
  { id: "expense", label: "Expense", icon: Receipt, group: "Operations" },
  {
    id: "manufacture-product-detail",
    label: "Manufacture Product Detail",
    icon: PackagePlus,
    group: "Operations",
  },
  {
    id: "summary-download",
    label: "Summary Download",
    icon: Download,
    group: "Reports",
  },
  {
    id: "logout",
    label: "Logout",
    icon: LogOut,
    group: "Overview",
  },
]

interface AppShellProps {
  currentPage: PageId
  onNavigate: (page: PageId) => void
  pageTitle: string
  pageSubtitle?: string
  pageActions?: React.ReactNode
  username?: string
  onResetSampleData: () => Promise<void> | void
  children: React.ReactNode
}

export function AppShell({
  currentPage,
  onNavigate,
  pageTitle,
  pageSubtitle,
  pageActions,
  username,
  onResetSampleData,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleSelectPage = (id: PageId) => {
    onNavigate(id)
    setMobileMenuOpen(false)
  }

  const renderNavLinks = (collapsed: boolean) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3" aria-label="Primary Navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = currentPage === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectPage(item.id)}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
              active
                ? "bg-emerald-700 text-white shadow-xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
              collapsed && "justify-center px-2",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="flex min-h-svh w-full bg-muted/30 text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r bg-background transition-all duration-200 lg:flex",
          sidebarCollapsed ? "w-16" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b px-3",
            sidebarCollapsed ? "justify-center" : "justify-between",
          )}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
                ASM
              </div>
              <div className="truncate">
                <div className="truncate text-sm font-semibold leading-tight">ASM Foods</div>
                <div className="truncate text-[11px] text-muted-foreground">Operations SPA</div>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <ChevronLeft className="size-4" />
            )}
          </Button>
        </div>

        {renderNavLinks(sidebarCollapsed)}

        <div className="border-t p-2">
          <Button
            variant="ghost"
            size={sidebarCollapsed ? "icon" : "sm"}
            className={cn(
              "w-full text-muted-foreground hover:text-foreground",
              !sidebarCollapsed && "justify-start gap-2",
            )}
            onClick={onResetSampleData}
            title="Reset sample data in localStorage"
          >
            <RotateCcw className="size-4 shrink-0" />
            {!sidebarCollapsed && <span>Reset Sample Data</span>}
          </Button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r bg-background shadow-xl">
            <div className="flex h-16 items-center justify-between border-b px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
                  ASM
                </div>
                <span className="text-sm font-semibold">ASM Food Product</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X className="size-5" />
              </Button>
            </div>
            {renderNavLinks(false)}
            <div className="border-t p-3">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={() => {
                  onResetSampleData()
                  setMobileMenuOpen(false)
                }}
              >
                <RotateCcw className="size-4" />
                <span>Reset Sample Data</span>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Global Company Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="size-5" />
            </Button>

            {/* Logo Placeholder + Company Name */}
            <div className="flex items-center gap-3">
              <div
                aria-label="ASM Food Product Logo"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
              >
                <FileSpreadsheet className="size-5" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight sm:text-lg">
                  ASM Food Product
                </h1>
                <p className="hidden text-xs text-muted-foreground sm:block">
                  Organic Millets, Spices &amp; Production Management
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="hidden items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 sm:inline-flex">
              <span className="size-2 rounded-full bg-emerald-500" />
              Django REST API
            </span>
            {username && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => onNavigate("logout")}
              >
                <LogOut className="size-3.5" />
                <span>{username} • Logout</span>
              </Button>
            )}
          </div>
        </header>

        {/* Sub-header: Current Page Name + Page-Level Action Buttons */}
        <div className="border-b bg-background px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">{pageTitle}</h2>
              {pageSubtitle && (
                <p className="text-xs text-muted-foreground sm:text-sm">{pageSubtitle}</p>
              )}
            </div>
            {pageActions && <div className="flex items-center gap-2">{pageActions}</div>}
          </div>
        </div>

        <Separator className="hidden" />

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
