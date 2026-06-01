import { Info } from 'lucide-react'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverDescription,
} from '../ui/popover'

interface InfoIconProps {
  description: string
  title?: string
}

export function InfoIcon({ description, title }: InfoIconProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center cursor-pointer rounded-full transition-colors shadow hover:shadow-md"
          aria-label="More information"
        >
          <Info className="w-4 h-4 text-amber-600 hover:text-amber-800" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" className="w-80">
        {title && <div className="font-medium text-sm mb-2">{title}</div>}
        <PopoverDescription className="text-sm leading-relaxed">
          {description}
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  )
}
