import { createFileRoute, redirect } from '@tanstack/react-router'
import { LoginPage } from '#/components/login-page'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    const { authToken } = context.auth

    if (authToken) {
      throw redirect({
        to: '/',
      })
    }
  },
  component: LoginPage,
})
