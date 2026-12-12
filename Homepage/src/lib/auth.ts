import { apiRequest } from "@/lib/api"

const AUTH_STORAGE_KEY = "asm_food_product_auth_v1"

export interface AuthSession {
  token: string
  username: string
  loggedInAt: string
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (
      !parsed ||
      typeof parsed.token !== "string" ||
      !parsed.token ||
      typeof parsed.username !== "string" ||
      !parsed.loggedInAt
    ) {
      return null
    }
    return {
      token: parsed.token,
      username: parsed.username,
      loggedInAt: parsed.loggedInAt,
    }
  } catch {
    return null
  }
}

export function saveAuthSession(session: AuthSession): void {
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  } catch (err) {
    console.error("Failed to save auth session:", err)
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch (err) {
    console.error("Failed to clear auth session:", err)
  }
}

export async function loginWithApi(
  username: string,
  password: string,
): Promise<AuthSession> {
  const session = await apiRequest<AuthSession>("/api/auth/login/", {
    method: "POST",
    body: { username: username.trim(), password },
  })
  saveAuthSession(session)
  return session
}

export async function logoutWithApi(token: string | null): Promise<void> {
  try {
    if (token) {
      await apiRequest("/api/auth/logout/", {
        method: "POST",
        token,
      })
    }
  } catch {
    // Clear local session even if backend token already expired
  } finally {
    clearAuthSession()
  }
}
