import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { ErrorBoundary } from "@/components/ErrorBoundary"

function ThrowingComponent(): React.ReactElement {
  throw new Error("Test error")
}

function WorkingComponent() {
  return <div>All good</div>
}

describe("ErrorBoundary", () => {
  it("renders children when no error", () => {
    render(
      <ErrorBoundary>
        <WorkingComponent />
      </ErrorBoundary>
    )
    expect(screen.getByText("All good")).toBeInTheDocument()
  })

  it("renders error UI when child throws", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <ThrowingComponent />
      </ErrorBoundary>
    )
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument()
    spy.mockRestore()
  })

  it("shows retry button", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <ErrorBoundary>
        <ThrowingComponent />
      </ErrorBoundary>
    )
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument()
    spy.mockRestore()
  })
})
