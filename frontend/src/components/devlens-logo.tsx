"use client"
import { useId } from "react"
import { cn } from "@/lib/utils"

interface DevLensMarkProps {
  size?: number
  className?: string
}

export function DevLensMark({ size = 32, className }: DevLensMarkProps) {
  const uid = useId().replace(/:/g, "")
  const bgId = `${uid}-bg`
  const gradId = `${uid}-grad`
  const sparkId = `${uid}-spark`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141129" />
          <stop offset="100%" stopColor="#09090F" />
        </linearGradient>
        <linearGradient id={gradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id={sparkId} x1="25" y1="23" x2="39" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill={`url(#${bgId})`} stroke={`url(#${gradId})`} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="19" stroke={`url(#${gradId})`} strokeWidth="3" strokeDasharray="86 14" strokeLinecap="round" />
      <path d="M23.5 26.5L18 32L23.5 37.5" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40.5 26.5L46 32L40.5 37.5" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 23.5L34.1 29.9L40.5 32L34.1 34.1L32 40.5L29.9 34.1L23.5 32L29.9 29.9L32 23.5Z" fill={`url(#${sparkId})`} />
    </svg>
  )
}
