import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { render, fireEvent, screen, cleanup, act } from "@testing-library/react"
import { FadingVideo } from "@/components/fading-video"

beforeEach(() => {
  HTMLMediaElement.prototype.load = vi.fn()
  HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  HTMLMediaElement.prototype.pause = vi.fn()
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.restoreAllMocks()
})

describe("FadingVideo", () => {
  it("starts at opacity 0 and fades in to 1 on loadeddata", () => {
    const { container } = render(<FadingVideo src="/demo.mp4" fadeDuration={400} />)
    const video = container.querySelector("video") as HTMLVideoElement
    expect(video).toBeTruthy()
    expect(video.style.opacity).toBe("0")
    expect(video.style.transition).toContain("400ms")

    fireEvent.loadedData(video)
    expect(video.style.opacity).toBe("1")
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
  })

  it("fades out shortly before the video ends and loops back in", () => {
    vi.useFakeTimers()
    const { container } = render(
      <FadingVideo src="/demo.mp4" fadeOutBeforeEnd={0.5} loopDelay={100} />
    )
    const video = container.querySelector("video") as HTMLVideoElement

    fireEvent.loadedData(video)
    expect(video.style.opacity).toBe("1")

    Object.defineProperty(video, "duration", { value: 5, configurable: true })
    Object.defineProperty(video, "currentTime", { value: 4.6, writable: true, configurable: true })
    fireEvent.timeUpdate(video)
    expect(video.style.opacity).toBe("0")

    fireEvent.ended(video)
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(video.style.opacity).toBe("1")
    expect(video.currentTime).toBe(0)
  })

  it("renders fallback content if the video errors", () => {
    const { container } = render(
      <FadingVideo src="/broken.mp4" fallback={<div>Video unavailable</div>} />
    )
    const video = container.querySelector("video") as HTMLVideoElement
    fireEvent.error(video)
    expect(screen.getByText("Video unavailable")).toBeInTheDocument()
  })
})
