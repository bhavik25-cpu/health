import { cn } from '../utils/cn';

export const Input = ({ 
  className, 
  type = 'text', 
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  error,
  ...props 
}) => {
  return (
    <input
      type={type}
      className={cn(
        // Base styles
        'flex h-10 min-h-[44px] w-full rounded-md border bg-background px-3 py-2 text-base',
        // Ring offset for focus
        'ring-offset-background',
        // File input styles
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        // Placeholder styles
        'placeholder:text-muted-foreground',
        // Focus styles for accessibility (visible focus ring)
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        // Disabled styles
        'disabled:cursor-not-allowed disabled:opacity-50',
        // Error styles
        error || ariaInvalid ? 'border-red-500 focus-visible:ring-red-500' : 'border-input',
        className
      )}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid || !!error}
      {...props}
    />
  );
};
