import { AlertCircle, ChevronDown } from 'lucide-react'

interface FormSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  error?: { message?: string }
  options: Array<{ value: string; label: string }>
  placeholder?: string
  helperText?: string
}

export function FormSelect({
  label,
  error,
  options,
  placeholder = 'Select an option',
  helperText,
  ...props
}: FormSelectProps) {
  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <select
          className={`w-full px-4 py-3 rounded-lg border-2 transition-colors duration-200 bg-white dark:bg-gray-800 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none appearance-none cursor-pointer ${
            error
              ? 'border-red-500 focus:border-red-600'
              : 'border-gray-200 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400'
          }`}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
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
