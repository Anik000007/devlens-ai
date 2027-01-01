"use client"
import React, { useRef, useEffect, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"

interface BlurTextProps {
  text: string
  className?: string
  wordDelay?: number
}

export function BlurText({ text, className, wordDelay = 0.08 }: BlurTextProps) {
  const [isInView, setIsInView] = useState(false)
  const containerRef = useRef<HTMLParagraphElement>(null)
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === "undefined") return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true)
          observer.unobserve(entry.target)
        }
      },
      { threshold: 0.1 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const words = text.trim().split(/\s+/).filter(Boolean)

  return (
    <p
      ref={containerRef}
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        rowGap: "0.1em",
      }}
    >
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          initial={prefersReducedMotion ? false : { filter: "blur(10px)", opacity: 0, y: 50 }}
          animate={
            prefersReducedMotion
              ? { opacity: 1 }
              : isInView
                ? {
                    filter: ["blur(10px)", "blur(5px)", "blur(0px)"],
                    opacity: [0, 0.5, 1],
                    y: [50, -5, 0],
                  }
                : {}
          }
          transition={
            !prefersReducedMotion && isInView
              ? {
                  duration: 0.7,
                  times: [0, 0.5, 1],
                  ease: "easeOut",
                  delay: i * wordDelay,
                }
              : undefined
          }
          style={{
            display: "inline-block",
            marginRight: "0.28em",
          }}
        >
          {word}
        </motion.span>
      ))}
    </p>
  )
}
