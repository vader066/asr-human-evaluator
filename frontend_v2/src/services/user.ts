import { type User, AuthError } from '#/types/auth'
import api from './auth/client'

export type LanguagePreference = 'twi' | 'dagbani' | 'ewe'

interface UpdateLanguagePreferencePayload {
  language: LanguagePreference
}

export const userService = {
  async updateLanguagePreference(
    userId: string,
    language: LanguagePreference,
  ): Promise<User> {
    try {
      const response = await api.put<User>(
        `/users/${userId}/language`,
        {
          language,
        } as UpdateLanguagePreferencePayload,
      )

      // Update cached user data
      const userData = response.data
      localStorage.setItem('user_data', JSON.stringify(userData))

      return userData
    } catch (error: any) {
      const serverMessage =
        error.response?.data?.message ??
        error.message ??
        'Failed to update language preference'
      const serverStatus = error.response?.status ?? 500
      throw new AuthError(serverMessage, serverStatus, error)
    }
  },
}
