import { useAuth } from '#/providers/auth-provider'

export function useAuthData() {
  const { user, login, logout, isLoading, error, refreshAuth } = useAuth()

  return {
    user,
    login,
    logout,
    refreshAuth,
    isLoading,
    error,
  }
}
