import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { ReviewDetailSkeleton, TableSkeleton, StatCardSkeleton } from "@/components/Skeletons"

describe("Skeletons", () => {
  it("renders ReviewDetailSkeleton", () => {
    const { container } = render(<ReviewDetailSkeleton />)
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument()
  })

  it("renders TableSkeleton with custom rows", () => {
    const { container } = render(<TableSkeleton rows={3} />)
    const skeletons = container.querySelectorAll(".animate-pulse")
    expect(skeletons.length).toBeGreaterThanOrEqual(3)
  })

  it("renders TableSkeleton with default rows", () => {
    const { container } = render(<TableSkeleton />)
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument()
  })

  it("renders StatCardSkeleton", () => {
    const { container } = render(<StatCardSkeleton />)
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument()
  })
})
