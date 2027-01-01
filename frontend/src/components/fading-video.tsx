"use client"
import React, { useRef, useEffect, useState, useSyncExternalStore } from "react"

export interface FadingVideoProps {
  src: string
  poster?: string
  className?: string
  style?: React.CSSProperties
  /** Duration of fade-in and fade-out transitions in milliseconds (default: 500). */
  fadeDuration?: number
  /** Seconds before the end of the clip to begin fading out (default: 0.55). */
  fadeOutBeforeEnd?: number
  /** Pause in milliseconds between loop cycles while faded out (default: 100). */
  loopDelay?: number
  /** Pause playback when scrolled outside the viewport (default: true). */
  pauseWhenOffscreen?: boolean
  /** Disable fade/autoplay animation when user prefers reduced motion (default: true). */
  respectReducedMotion?: boolean
  /** Optional fallback rendered if the video fails to load. */
  fallback?: React.ReactNode
  /** Accessible label; when omitted, the video is treated as decorative (`aria-hidden`). */
  ariaLabel?: string
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {}
  const mq = window.matchMedia(REDUCED_MOTION_QUERY)
  mq.addEventListener?.("change", listener)
  return () => mq.removeEventListener?.("change", listener)
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}

export function FadingVideo({
  src,
  poster,
  className,
  style,
  fadeDuration = 500,
  fadeOutBeforeEnd = 0.55,
  loopDelay = 100,
  pauseWhenOffscreen = true,
  respectReducedMotion = true,
  fallback,
  ariaLabel,
}: FadingVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const loopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fadingOutRef = useRef(false)
  const inViewRef = useRef(true)

  const [visible, setVisible] = useState(false)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const systemReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  )
  const reducedMotion = respectReducedMotion && systemReducedMotion
  const failed = failedSrc === src

  useEffect(() => {
    const video = videoRef.current
    if (!video || !pauseWhenOffscreen || typeof IntersectionObserver === "undefined") {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting
        if (entry.isIntersecting && !reducedMotion) {
          video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: 0.05 }
    )

    observer.observe(video)
    return () => observer.disconnect()
  }, [pauseWhenOffscreen, reducedMotion])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let cancelled = false
    fadingOutRef.current = false

    const clearLoopTimer = () => {
      if (loopTimerRef.current !== null) {
        clearTimeout(loopTimerRef.current)
        loopTimerRef.current = null
      }
    }

    const startPlayback = () => {
      if (cancelled) return
      setFailedSrc(null)
      setVisible(true)
      if (!reducedMotion && inViewRef.current) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    }

    const handleLoadedData = () => {
      startPlayback()
    }

    const handleTimeUpdate = () => {
      if (reducedMotion) return
      const { duration, currentTime } = video
      if (!duration || Number.isNaN(duration)) return
      if (duration <= fadeOutBeforeEnd * 1.5) return

      const timeLeft = duration - currentTime
      if (!fadingOutRef.current && timeLeft <= fadeOutBeforeEnd && timeLeft > 0) {
        fadingOutRef.current = true
        setVisible(false)
      }
    }

    const handleEnded = () => {
      setVisible(false)
      clearLoopTimer()
      loopTimerRef.current = setTimeout(() => {
        const v = videoRef.current
        if (!v || cancelled) return
        v.currentTime = 0
        fadingOutRef.current = false
        setVisible(true)
        if (!reducedMotion && inViewRef.current) {
          v.play().catch(() => {})
        }
      }, loopDelay)
    }

    const handleError = () => {
      clearLoopTimer()
      setVisible(false)
      setFailedSrc(src)
    }

    video.addEventListener("loadeddata", handleLoadedData)
    video.addEventListener("timeupdate", handleTimeUpdate)
    video.addEventListener("ended", handleEnded)
    video.addEventListener("error", handleError)

    if (video.readyState >= 2) {
      Promise.resolve().then(startPlayback)
    } else {
      video.load()
    }

    return () => {
      cancelled = true
      clearLoopTimer()
      video.removeEventListener("loadeddata", handleLoadedData)
      video.removeEventListener("timeupdate", handleTimeUpdate)
      video.removeEventListener("ended", handleEnded)
      video.removeEventListener("error", handleError)
    }
  }, [src, fadeOutBeforeEnd, loopDelay, reducedMotion])

  if (failed && fallback) {
    return <>{fallback}</>
  }

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      className={className}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      tabIndex={ariaLabel ? undefined : -1}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transition: reducedMotion
          ? undefined
          : `opacity ${fadeDuration}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        willChange: "opacity",
      }}
      autoPlay={!reducedMotion}
      muted
      playsInline
      preload="auto"
    />
  )
}
