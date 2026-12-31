'use client'

import type { CSSProperties } from 'react'
import { NumberField } from '@heroui/react'
import { AddCircleIcon, MinusCircleIcon } from '@solar-icons/react/linear'

export interface QuantityCounterProps {
  ariaLabel: string
  value: number
  minValue?: number
  maxValue?: number
  step?: number
  onChange: (value: number) => void
  tone?: 'primary' | 'secondary'
  size?: 'sm' | 'md'
  className?: string
}

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'h-11! min-h-11! grid-cols-[1fr_28px_1fr]! sm:h-9! sm:min-h-9! sm:grid-cols-[1fr_36px_1fr]!',
  md: 'h-11! min-h-11! grid-cols-[1fr_28px_1fr]! sm:h-11! sm:min-h-11! sm:grid-cols-[1fr_40px_1fr]!',
}

const DECREMENT_BUTTON_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'w-full! h-full! justify-start! ps-2.5! sm:ps-3!',
  md: 'w-full! h-full! justify-start! ps-2! sm:ps-3!',
}

const INCREMENT_BUTTON_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'w-full! h-full! justify-end! pe-2.5! sm:pe-3!',
  md: 'w-full! h-full! justify-end! pe-2! sm:pe-3!',
}

const ICON_SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'size-[18px] sm:size-5',
  md: 'size-[19px] sm:size-5',
}

const TONE_GROUP_STYLES: Record<'primary' | 'secondary', CSSProperties> = {
  primary: {
    '--number-field-group-bg': 'var(--primary)',
    '--number-field-group-bg-hover': 'var(--primary)',
    '--number-field-group-bg-focus': 'var(--primary)',
  } as CSSProperties,
  secondary: {
    '--number-field-group-bg': 'var(--secondary)',
    '--number-field-group-bg-hover': 'var(--secondary)',
    '--number-field-group-bg-focus': 'var(--secondary)',
  } as CSSProperties,
}

const TONE_GROUP_CLASSES: Record<'primary' | 'secondary', string> = {
  primary: 'bg-primary! text-primary-foreground hover:bg-primary!',
  secondary: 'bg-secondary! text-secondary-foreground hover:bg-secondary!',
}

export function QuantityCounter({
  ariaLabel,
  value,
  minValue = 0,
  maxValue,
  step = 1,
  onChange,
  tone = 'secondary',
  size = 'sm',
  className = 'w-full',
}: QuantityCounterProps) {
  const foregroundClass =
    tone === 'secondary'
      ? 'text-secondary-foreground!'
      : 'text-primary-foreground!'

  return (
    <NumberField
      aria-label={ariaLabel}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      value={value}
      onChange={onChange}
      variant="secondary"
      className={`@container ${className}`}
    >
      <NumberField.Group
        style={TONE_GROUP_STYLES[tone]}
        className={`w-full rounded-lg [--field-radius:0.75rem] ${SIZE_CLASSES[size]} ${TONE_GROUP_CLASSES[tone]}`}
      >
        <NumberField.DecrementButton
          className={`border-0 bg-transparent! hover:bg-transparent! data-[hovered=true]:bg-transparent! ${DECREMENT_BUTTON_CLASSES[size]} ${foregroundClass}`}
        >
          <MinusCircleIcon className={ICON_SIZE_CLASSES[size]} />
        </NumberField.DecrementButton>
        <NumberField.Input
          className={`h-full w-full! min-w-0! px-0! py-0! text-center text-xs font-black selection:bg-background/20 sm:text-sm ${foregroundClass}`}
        />
        <NumberField.IncrementButton
          className={`border-0 bg-transparent! hover:bg-transparent! data-[hovered=true]:bg-transparent! ${INCREMENT_BUTTON_CLASSES[size]} ${foregroundClass}`}
        >
          <AddCircleIcon className={ICON_SIZE_CLASSES[size]} />
        </NumberField.IncrementButton>
      </NumberField.Group>
    </NumberField>
  )
}
