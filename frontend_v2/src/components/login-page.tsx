import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Link } from '@tanstack/react-router'
import { Loader } from 'lucide-react'
import { toast } from 'sonner'
import { FormInput } from '#/components/form-input'
import { loginSchema, type LoginFormData } from '#/schemas/auth'
import { useAuthData } from '#/hooks/auth'

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthData()
  const [isLoading, setIsLoading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true)
      await login(data.email, data.password)
      toast.success('Login successful!')
      navigate({ to: '/app/samples' })
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Login failed. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-150 p-8 space-y-6">
      <img src="/icons/sankofa-icon.png" width="72" height="72" />
      <div className="flex flex-col gap-3 mb-10">
        <h1 className="text-3xl font-semibold">Login to your Account</h1>
        <p className="text-sm">Start evaluating model performance</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 text-gray-900 dark:text-white"
      >
        <FormInput
          {...register('email')}
          label="Email Address"
          type="email"
          placeholder="your@email.com"
          error={errors.email}
          icon="email"
          disabled={isLoading}
        />

        <FormInput
          {...register('password')}
          label="Password"
          type="password"
          placeholder="••••••••"
          error={errors.password}
          icon="password"
          disabled={isLoading}
        />

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-[#7F265B] disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 mt-6"
        >
          {isLoading ? (
            <>
              <Loader className="w-5 h-5 animate-spin" />
              Signing in...
            </>
          ) : (
            <>Login</>
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400">
            Don't have an account?
          </span>
        </div>
      </div>

      {/* Sign Up Link */}
      <Link
        to="/signup"
        className="w-full border border-[#7F265B] font-semibold py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
      >
        Create Account
      </Link>
    </div>
  )
}
