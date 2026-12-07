import Image from 'next/image'
import { cn } from '@/lib/utils'

type BrandMarkProps = {
  className?: string
  /** Icon-only spiral (replaces the old GraduationCap / Sparkles mark). */
  iconOnly?: boolean
  /** Icon size in px (default 40). */
  size?: number
  /** Show wordmark text next to the spiral. */
  showWordmark?: boolean
  wordmarkClassName?: string
}

/**
 * Spanish2Go brand lockup: spiral mark + optional "spanish2go" wordmark.
 * Prefer this over hardcoded "Academia." text + Lucide icons.
 */
export function BrandMark({
  className,
  iconOnly = false,
  size = 40,
  showWordmark = !iconOnly,
  wordmarkClassName,
}: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <Image
        src="/brand/espiral.png"
        alt={showWordmark ? '' : 'Spanish2Go'}
        width={size}
        height={size}
        className="shrink-0 rounded-xl"
        priority
      />
      {showWordmark ? (
        <span
          className={cn(
            'font-semibold tracking-tight text-foreground',
            wordmarkClassName,
          )}
        >
          spanish2go
        </span>
      ) : null}
    </span>
  )
}
