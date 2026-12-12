import { describe, expect, it } from "vitest"
import { loginSchema, registerSchema } from "@/lib/validations/auth"
import { createIssueSchema } from "@/lib/validations/issue"

describe("loginSchema", () => {
  it("rejects an invalid email", () => {
    expect(loginSchema.safeParse({ email: "nope", password: "x" }).success).toBe(false)
  })
  it("accepts valid credentials", () => {
    expect(loginSchema.safeParse({ email: "qa@example.com", password: "x" }).success).toBe(true)
  })
})

describe("registerSchema", () => {
  it("requires a password of at least 8 characters", () => {
    const result = registerSchema.safeParse({ name: "Taras", email: "t@example.com", password: "short", role: "DEV" })
    expect(result.success).toBe(false)
  })
})

describe("createIssueSchema", () => {
  const valid = {
    title: "Login button does nothing",
    description: "Clicking the login button on Safari has no effect.",
    priority: "HIGH",
    severity: "MAJOR",
    environment: "",
    subscribeToUpdates: true,
  }
  it("accepts a valid issue", () => {
    expect(createIssueSchema.safeParse(valid).success).toBe(true)
  })
  it("rejects a too short title", () => {
    expect(createIssueSchema.safeParse({ ...valid, title: "Bug" }).success).toBe(false)
  })
})
