import { render, screen, act } from "@testing-library/react"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { ToastProvider, useToast } from "@/components/Toast"

function TestComponent() {
  const { toast } = useToast()
  return (
    <div>
      <button onClick={() => toast("Success!", "success")}>Success</button>
      <button onClick={() => toast("Error!", "error")}>Error</button>
      <button onClick={() => toast("Info!", "info")}>Info</button>
    </div>
  )
}

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("renders children", () => {
    render(
      <ToastProvider>
        <div>Child content</div>
      </ToastProvider>
    )
    expect(screen.getByText("Child content")).toBeInTheDocument()
  })

  it("shows toast on call", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    )
    act(() => {
      screen.getByText("Success").click()
    })
    expect(screen.getByText("Success!")).toBeInTheDocument()
  })

  it("shows different toast types", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    )
    act(() => {
      screen.getByText("Error").click()
    })
    expect(screen.getByText("Error!")).toBeInTheDocument()
  })

  it("auto-dismisses after 4 seconds", () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    )
    act(() => {
      screen.getByText("Info").click()
    })
    expect(screen.getByText("Info!")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(4000)
    })
    expect(screen.queryByText("Info!")).not.toBeInTheDocument()
  })

  it("throws when used outside provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    function BadToast() {
      const { toast } = useToast()
      return <button onClick={() => toast("test")}>test</button>
    }
    expect(() => render(<BadToast />)).toThrow("useToast must be used within ToastProvider")
    spy.mockRestore()
  })
})
