export interface LoginResponse {
  access_token: string
  user: User
}

export type UserRole = 'admin' | 'evaluator'

export interface User {
  id: string // UUID
  role: UserRole
  first_name: string
  last_name: string
  email: string // EmailStr
  preferred_language: string | null
  created_at: string // ISO 8601 datetime string
  updated_at: string // ISO 8601 datetime string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface UserCreate {
  role: UserRole
  first_name: string
  last_name: string
  email: string
  password: string
}

export class AuthError extends Error {
  status: number
  originalError?: unknown

  constructor(message: string, status: number = 400, originalError?: unknown) {
    super(message)
    this.name = 'AuthError'
    this.status = status
    this.originalError = originalError
  }
}

export class ServerError extends Error {
  status: number

  constructor(message: string, originalError: any) {
    super(
      originalError.response?.data?.message || originalError.message || message,
    )
    this.name = 'ServerError'
    this.status = originalError.response?.status || 500
  }
}
