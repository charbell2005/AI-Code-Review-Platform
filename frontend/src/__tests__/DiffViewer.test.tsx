import { render, screen, act } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { DiffViewer } from "@/components/DiffViewer"

describe("DiffViewer", () => {
  it("renders title", () => {
    render(
      <DiffViewer
        original="def foo(): pass"
        revised="def foo(): return 1"
        title="Add return"
      />
    )
    expect(screen.getByText("Add return")).toBeInTheDocument()
  })

  it("renders code by default (expanded)", () => {
    render(
      <DiffViewer
        original="x = 1"
        revised="x = 2"
        title="Change x"
      />
    )
    expect(screen.getByText("x = 1")).toBeInTheDocument()
    expect(screen.getByText("x = 2")).toBeInTheDocument()
  })

  it("shows added/removed counts", () => {
    render(
      <DiffViewer
        original="line1"
        revised="line1\nline2"
        title="Add line"
      />
    )
    expect(screen.getByText("+1")).toBeInTheDocument()
  })

  it("collapses on click", () => {
    render(
      <DiffViewer
        original="a"
        revised="b"
        title="Toggle"
      />
    )
    expect(screen.getByText("a")).toBeInTheDocument()
    const btn = screen.getByRole("button")
    act(() => { btn.click() })
    expect(screen.queryByText("a")).not.toBeInTheDocument()
  })

  it("uses default title when none provided", () => {
    render(
      <DiffViewer original="a" revised="b" />
    )
    expect(screen.getByText("Code Diff")).toBeInTheDocument()
  })
})
