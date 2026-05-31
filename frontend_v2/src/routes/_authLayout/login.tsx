import { createFileRoute, redirect } from '@tanstack/react-router'
import { LoginPage } from '#/components/login-page'

export const Route = createFileRoute('/_authLayout/login')({
  beforeLoad: ({ context }) => {
    const { authToken } = context.auth

    if (authToken && authToken !== 'undefined') {
      throw redirect({
        to: '/',
      })
    }
  },
  component: LoginPage,
})
