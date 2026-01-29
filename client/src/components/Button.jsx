import { cn } from '../utils/cn';

export const Button = ({ 
  children, 
  variant = 'default', 
  size = 'default', 
  className, 
  disabled,
  'aria-label': ariaLabel,
  type = 'button',
  ...props 
}) => {
  const variants = {
    default: 'bg-primary text-primary-foreground hover:bg-primary/90',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
    outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline',
  };

  // Sizes with minimum touch target (44x44px for mobile accessibility)
  const sizes = {
    default: 'h-10 min-h-[44px] px-4 py-2',
    sm: 'h-9 min-h-[44px] px-3 text-sm',
    lg: 'h-11 min-h-[44px] px-8',
    icon: 'h-10 w-10 min-h-[44px] min-w-[44px]',
  };

  return (
    <button
      type={type}
      className={cn(
        // Base styles
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors',
        // Focus styles for accessibility (visible focus ring)
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        // Disabled styles
        'disabled:opacity-50 disabled:pointer-events-none',
        // Variant and size
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};
