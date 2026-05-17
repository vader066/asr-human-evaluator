import { useAuth } from '#/providers/auth-provider'

export function useAuthData() {
  const { user, login, logout, isLoading, error, refreshAuth, authToken } =
    useAuth()

  return {
    user,
    login,
    logout,
    refreshAuth,
    isLoading,
    error,
    authToken,
  }
}
