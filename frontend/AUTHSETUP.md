# Frontend Auth Architecture Strategy

## Stack

- React
- Axios
- Zustand
- TanStack Router
- Context Provider

---

# Core Auth Philosophy

This architecture uses:

- Short-lived access tokens stored ONLY in memory
- Refresh tokens stored as secure httpOnly cookies
- Automatic refresh handled entirely by backend middleware
- Local storage ONLY for persisted user UI state

The frontend never persists access tokens.

---

# Important Security Distinction

## Local Storage User Object

The user object in local storage is NOT a security credential.

It is only:

- a UI persistence mechanism
- a route rendering hint
- a session continuity convenience

Actual authorization is ALWAYS enforced by the backend using:

- access tokens
- refresh cookies
- session validation

Even if a malicious user manually edits localStorage, backend APIs remain protected.

---

# High-Level Flow

## Login

Backend returns:

- access token in response body
- refresh token as httpOnly cookie

Frontend:

- stores access token in memory
- stores user object in localStorage
- stores user object in Zustand

---

## Page Refresh

Memory is wiped:

- access token disappears

But:

- refresh cookie still exists
- localStorage user still exists

Frontend:

- restores user from localStorage
- allows protected routes immediately

The first API request:

- either succeeds normally
- or silently refreshes through backend middleware

---

## Refresh Failure

If refresh fails:

- backend returns 401
- frontend clears auth state
- frontend redirects to login

---

# Desired UX Characteristics

This architecture avoids:

- bootstrap `/me` requests
- auth loading screens on every refresh
- blocking route rendering while checking auth

Instead:

- route rendering is optimistic
- backend remains the source of truth

---

# Recommended Folder Structure

```txt
src/
├── api/
│   ├── axios.ts
│   └── interceptors.ts
│
├── auth/
│   ├── auth-store.ts
│   ├── auth-provider.tsx
│   ├── auth-types.ts
│   ├── auth-utils.ts
│   └── protected-route.tsx
│
├── routes/
│   └── ...
│
├── router/
│   └── router.tsx
│
└── main.tsx
```

---

# Auth State Design

## Zustand Store

The store should contain:

```ts
type AuthState = {
  user: User | null
  accessToken: string | null

  setUser: (user: User | null) => void
  setAccessToken: (token: string | null) => void

  logout: () => void
}
```

---

# Important Design Decision

## Persist ONLY the User Object

DO NOT persist:

- access token
- refresh token

Persist ONLY:

- user object

---

# Zustand Store Example

```ts
import { create } from 'zustand'

type User = {
  id: string
  email: string
}

type AuthState = {
  user: User | null
  accessToken: string | null

  setUser: (user: User | null) => void
  setAccessToken: (token: string | null) => void

  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),

  accessToken: null,

  setUser: (user) => {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user))
    } else {
      localStorage.removeItem('user')
    }

    set({ user })
  },

  setAccessToken: (token) => {
    set({ accessToken: token })
  },

  logout: () => {
    localStorage.removeItem('user')

    set({
      user: null,
      accessToken: null,
    })
  },
}))
```

---

# Axios Configuration

## Core Requirements

Axios MUST:

- send cookies automatically
- attach access token from memory
- capture refreshed access tokens from headers
- handle logout on refresh failure

---

# Axios Instance

```ts
import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
})
```

---

# Why withCredentials is Required

Without:

```ts
withCredentials: true
```

the browser will NOT send:

- refresh cookies

This breaks automatic refresh entirely.

---

# Request Interceptor

Attach in-memory access token.

```ts
import { useAuthStore } from '@/auth/auth-store'

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})
```

---

# Response Interceptor

Backend refresh middleware returns:

```http
Authorization: Bearer NEW_ACCESS_TOKEN
```

Frontend must capture it.

```ts
api.interceptors.response.use(
  (response) => {
    const authHeader = response.headers.authorization

    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7)

      useAuthStore.getState().setAccessToken(token)
    }

    return response
  },

  async (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout()

      window.location.href = '/login'
    }

    return Promise.reject(error)
  },
)
```

---

# Important Backend Requirement

Backend MUST expose the Authorization header:

```http
Access-Control-Expose-Headers: Authorization
```

Otherwise frontend cannot read it.

---

# Login Flow

## Frontend Login Request

```ts
const response = await api.post('/auth/login', {
  email,
  password,
})
```

---

# Expected Backend Response

## Response Body

```json
{
  "accessToken": "jwt",
  "user": {
    "id": "123",
    "email": "test@example.com"
  }
}
```

## Response Cookie

```http
Set-Cookie: refreshToken=...
```

httpOnly cookie is automatic and inaccessible to JS.

---

# Frontend Login Handling

```ts
const { accessToken, user } = response.data

authStore.setAccessToken(accessToken)
authStore.setUser(user)
```

---

# Protected Route Strategy

## IMPORTANT

Protected routes DO NOT validate auth.

They only determine:

- whether to render protected UI
- whether to redirect to login

Actual security is handled by backend APIs.

---

# Protected Route Component

```tsx
import { Navigate } from '@tanstack/react-router'
import { useAuthStore } from '@/auth/auth-store'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user)

  if (!user) {
    return <Navigate to="/login" />
  }

  return children
}
```

---

# Why This Works

On refresh:

- localStorage still contains user
- route renders immediately

Then:

- API requests determine real auth status

If refresh token expired:

- backend returns 401
- interceptor logs user out
- user redirected to login

---

# Recommended TanStack Router Pattern

```tsx
{
  path: "/dashboard",
  component: () => (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  ),
}
```

---

# Auth Provider Purpose

Context provider is optional for state itself because Zustand already handles global state.

However it is still useful for:

- initializing interceptors
- exposing auth helpers
- centralizing auth logic

---

# Recommended Auth Provider

```tsx
import { createContext, useContext } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthContext.Provider value={null}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
```

---

# Logout Flow

## Frontend

```ts
await api.post('/auth/logout')

authStore.logout()
```

---

# Backend Logout

Backend:

- validates refresh cookie
- revokes session
- clears refresh cookie

---

# App Startup Flow

## On Hard Refresh

### Step 1

Memory resets:

```ts
accessToken = null
```

---

### Step 2

localStorage restores:

```ts
user = JSON.parse(localStorage.user)
```

---

### Step 3

Protected routes render immediately.

---

### Step 4

First API request occurs.

Example:

```ts
await api.get('/projects')
```

---

### Step 5

Backend middleware checks:

```txt
Access token valid?
    yes -> continue

No access token?
    yes -> try refresh cookie
```

---

### Step 6

If refresh succeeds:

- new access token generated
- new refresh cookie rotated
- request continues successfully

Frontend interceptor:

- captures new access token
- stores it in memory

---

### Step 7

User remains authenticated seamlessly.

---

# Failure Scenario

## Expired Refresh Token

### API Request

```ts
await api.get('/projects')
```

---

### Backend

```txt
Refresh invalid -> 401
```

---

### Frontend Interceptor

```ts
logout()
redirect('/login')
```

---

# Important Production Considerations

## 1. Handle Concurrent Refresh Requests

If multiple requests happen simultaneously after token expiry:

```txt
/projects
/tasks
/profile
```

all may attempt refresh simultaneously.

This can create:

- race conditions
- revoked-session conflicts

Backend should ideally:

- tolerate short overlap
- or implement refresh deduplication

---

# 2. Access Token Expiry

Keep access token short-lived.

Recommended:

- 5–15 minutes

---

# 3. Refresh Token Expiry

Recommended:

- 7–30 days

---

# 4. Cookie Security

Refresh cookies should be:

```txt
httpOnly
secure
sameSite=lax
```

or:

```txt
sameSite=none
secure=true
```

for cross-site setups.

---

# 5. Backend Remains Source of Truth

Never trust:

- localStorage
- Zustand state
- route guards

All sensitive authorization MUST happen server-side.

---

# Recommended Mental Model

```txt
localStorage.user
    =
UI persistence only

access token
    =
temporary request credential

refresh cookie
    =
real persistent session
```

---

# Final Architecture Summary

## Frontend Responsibilities

Frontend:

- stores access token in memory
- stores user object in localStorage
- attaches access token to requests
- reacts to 401 failures
- renders optimistic protected UI

---

## Backend Responsibilities

Backend:

- validates access tokens
- refreshes automatically using cookies
- rotates refresh sessions
- revokes invalid sessions
- enforces actual authorization

---

# Final Result

This architecture gives:

- secure session handling
- no persisted access tokens
- seamless silent refresh
- fast route rendering
- minimal startup requests
- clean SPA UX
