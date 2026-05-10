import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, Link } from '@tanstack/react-router'
import { UserPlus, Loader, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { FormInput } from '#/components/form-input'
import { FormSelect } from '#/components/form-select'
import { signupSchema, type SignupFormData } from '#/schemas/auth'
import { AuthService } from '#/services/auth'

export function SignupPage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
  })

  const password = watch('password')

  const onSubmit = async (data: SignupFormData) => {
    try {
      setIsLoading(true)
      // Create user data in the correct format
      const userData = {
        role: data.role as 'admin' | 'evaluator',
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: data.password,
      }

      await AuthService.signup(userData)
      toast.success('Account created successfully! Redirecting to login...')

      // Redirect to login after a short delay
      setTimeout(() => {
        navigate({ to: '/login' })
      }, 1000)
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Signup failed. Please try again.'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const roleOptions = [
    { value: 'evaluator', label: 'Evaluator' },
    { value: 'admin', label: 'Administrator' },
  ]

  const passwordStrength = {
    hasUppercase: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasMinLength: password?.length >= 8,
  }

  const allRequirementsMet = Object.values(passwordStrength).every(Boolean)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center">
              <UserPlus className="w-7 h-7 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Create Account
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Join us to get started
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 space-y-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5 text-gray-900 dark:text-white"
          >
            {/* Name Fields Row */}
            <div className="grid grid-cols-2 gap-4">
              <FormInput
                {...register('first_name')}
                label="First Name"
                type="text"
                placeholder="John"
                error={errors.first_name}
                icon="name"
                disabled={isLoading}
              />
              <FormInput
                {...register('last_name')}
                label="Last Name"
                type="text"
                placeholder="Doe"
                error={errors.last_name}
                icon="name"
                disabled={isLoading}
              />
            </div>

            {/* Email Field */}
            <FormInput
              {...register('email')}
              label="Email Address"
              type="email"
              placeholder="your@email.com"
              error={errors.email}
              icon="email"
              disabled={isLoading}
            />

            {/* Role Selection */}
            <FormSelect
              {...register('role')}
              label="Role"
              options={roleOptions}
              placeholder="Select a role"
              error={errors.role}
              disabled={isLoading}
            />

            {/* Password Field */}
            <div className="relative">
              <FormInput
                {...register('password')}
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                error={errors.password}
                icon="password"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-10 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Password Requirements */}
            {password && (
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Password Requirements
                </p>
                <div className="space-y-2">
                  <PasswordRequirement
                    met={passwordStrength.hasMinLength}
                    text="At least 8 characters"
                  />
                  <PasswordRequirement
                    met={passwordStrength.hasUppercase}
                    text="One uppercase letter"
                  />
                  <PasswordRequirement
                    met={passwordStrength.hasNumber}
                    text="One number"
                  />
                </div>
              </div>
            )}

            {/* Confirm Password Field */}
            <div className="relative">
              <FormInput
                {...register('confirm_password')}
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="••••••••"
                error={errors.confirm_password}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-10 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !allRequirementsMet}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-400 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 mt-6"
            >
              {isLoading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-5 h-5" />
                  Create Account
                </>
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
                Already have an account?
              </span>
            </div>
          </div>

          {/* Login Link */}
          <Link
            to="/login"
            className="w-full border-2 border-blue-500 text-blue-500 hover:bg-blue-50 dark:hover:bg-gray-700 font-semibold py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            Sign In
          </Link>
        </div>

        {/* Footer */}
        <p className="text-center text-gray-600 dark:text-gray-400 text-sm mt-6">
          By creating an account, you agree to our{' '}
          <button className="text-blue-500 hover:underline">
            Terms of Service
          </button>
        </p>
      </div>
    </div>
  )
}

interface PasswordRequirementProps {
  met: boolean
  text: string
}

function PasswordRequirement({ met, text }: PasswordRequirementProps) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
          met ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
        }`}
      >
        {met && <span className="text-white text-xs">✓</span>}
      </div>
      <span
        className={`text-sm ${
          met
            ? 'text-green-600 dark:text-green-400'
            : 'text-gray-600 dark:text-gray-400'
        }`}
      >
        {text}
      </span>
    </div>
  )
}
