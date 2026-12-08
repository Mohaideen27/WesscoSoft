const USERS_KEY = "app_users";
const SESSION_KEY = "app_session";

interface User {
  name: string;
  email: string;
  password: string;
}

async function hashPassword(password: string) {
  const data = new TextEncoder().encode(password);
  const hash = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function getUsers(): User[] {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

export async function register(
  name: string,
  email: string,
  password: string
) {
  const users = getUsers();

  if (users.some((user) => user.email === email.toLowerCase())) {
    throw new Error("Email already registered");
  }

  const hashedPassword = await hashPassword(password);

  users.push({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
  });

  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export async function login(email: string, password: string) {
  const users = getUsers();
  const hashedPassword = await hashPassword(password);

  const user = users.find(
    (u) =>
      u.email === email.toLowerCase() &&
      u.password === hashedPassword
  );

  if (!user) {
    throw new Error("Invalid email or password");
  }

  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      name: user.name,
      email: user.email,
    })
  );
}

export function getSession() {
  return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}