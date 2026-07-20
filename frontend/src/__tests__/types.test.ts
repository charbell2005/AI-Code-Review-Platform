import { describe, it, expect } from "vitest"
import { LANGUAGES } from "@/types"

describe("Types", () => {
  it("exports all expected languages", () => {
    expect(LANGUAGES).toContain("Python")
    expect(LANGUAGES).toContain("JavaScript")
    expect(LANGUAGES).toContain("TypeScript")
    expect(LANGUAGES).toContain("Java")
    expect(LANGUAGES).toContain("C++")
    expect(LANGUAGES).toContain("Go")
    expect(LANGUAGES).toContain("Rust")
    expect(LANGUAGES).toContain("PHP")
    expect(LANGUAGES).toContain("C#")
  })

  it("has 9 languages", () => {
    expect(LANGUAGES).toHaveLength(9)
  })

  it("all languages are strings", () => {
    LANGUAGES.forEach((lang) => {
      expect(typeof lang).toBe("string")
    })
  })
})
