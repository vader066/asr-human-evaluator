import { useMutation } from '@tanstack/react-query'
import { userService, type LanguagePreference } from '#/services/user'
import { useAuth } from '#/providers/auth-provider'

export function useUpdateLanguagePreference() {
  const { user } = useAuth()

  return useMutation({
    mutationFn: (language: LanguagePreference) => {
      if (!user?.id) {
        throw new Error('User ID not found')
      }
      return userService.updateLanguagePreference(user.id, language)
    },
  })
}
