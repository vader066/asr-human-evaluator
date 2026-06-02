import {
  AuthError,
  type LoginResponse,
  type User,
  type UserCreate,
} from '#/types/auth'

import api from './client'

export const AuthService = {
  getToken(): string | null {
    return localStorage.getItem('access_token')
  },

  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await api.post<LoginResponse>('/login', {
        email,
        password,
      })
      const token = response.data.access_token
      localStorage.setItem('access_token', token)
      const user: User = response.data.user

      localStorage.setItem('user_data', JSON.stringify(user))

      return response.data
    } catch (error: any) {
      const serverMessage =
        error.response?.data?.message ?? error.message ?? 'Login failed'
      const serverStatus = error.response?.status ?? 500
      throw new AuthError(serverMessage, serverStatus, error)
    }
  },

  async signup(userData: UserCreate): Promise<LoginResponse> {
    try {
      const response = await api.post<LoginResponse>('/signup', userData)
      const token = response.data.access_token
      localStorage.setItem('access_token', token)
      const user: User = response.data.user

      localStorage.setItem('user_data', JSON.stringify(user))

      return response.data
    } catch (error: any) {
      const serverMessage =
        error.response?.data?.message ?? error.message ?? 'Signup failed'
      const serverStatus = error.response?.status ?? 500
      throw new AuthError(serverMessage, serverStatus, error)
    }
  },

  async refreshToken(): Promise<string | null> {
    try {
      const response = await api.post<{ access_token: string }>('/refresh')
      const newToken = response.data.access_token
      if (!newToken) {
        this.logout()
        return null
      }
      localStorage.setItem('access_token', newToken)
      return newToken
    } catch (error) {
      this.logout()
      return null
    }
  },

  async logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user_data')
    api.post('/logout').catch((error) => {
      const serverMessage =
        error.response?.data?.message ?? error.message ?? 'Logout failed'
      const serverStatus = error.response?.status ?? 500
      throw new AuthError(serverMessage, serverStatus, error)
    })
  },

  getUserData(): User {
    const userData = localStorage.getItem('user_data')
    if (!userData) {
      throw new AuthError('No user data found', 401)
    }
    return JSON.parse(userData)
  },
}
