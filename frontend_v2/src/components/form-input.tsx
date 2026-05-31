import type {
  FieldValues,
  FieldPath,
  UseFormRegisterReturn,
} from 'react-hook-form'
import { Mail, Lock, User, AlertCircle } from 'lucide-react'

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: { message?: string }
  icon?: 'email' | 'password' | 'name'
  helperText?: string
}

export function FormInput({
  label,
  error,
  icon,
  helperText,
  ...props
}: FormInputProps) {
  const iconMap = {
    email: Mail,
    password: Lock,
    name: User,
  }

  const Icon = icon ? iconMap[icon] : null

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 stroke-1 w-5 h-5 text-gray-400" />
        )}
        <input
          className={`w-full px-4 ${Icon ? 'pl-10' : ''} py-3 rounded-lg border transition-colors duration-200 bg-white dark:bg-gray-800 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none ${
            error
              ? 'border-red-500 focus:border-red-600'
              : 'border-gray-200 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400'
          }`}
          {...props}
        />
      </div>
      {error && (
        <div className="flex items-center gap-1 mt-2 text-red-500 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{error.message}</span>
        </div>
      )}
      {helperText && !error && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {helperText}
        </p>
      )}
    </div>
  )
}
