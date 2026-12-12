import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { StatusBadge } from "@/components/status-badge"
import { PriorityBadge } from "@/components/priority-badge"

describe("StatusBadge", () => {
  it.each([
    ["NEW", "New"],
    ["IN_PROGRESS", "In Progress"],
    ["READY_FOR_QA", "Ready for QA"],
    ["CLOSED", "Closed"],
  ] as const)("renders %s as '%s'", (status, label) => {
    render(<StatusBadge status={status} />)
    expect(screen.getByText(label)).toBeInTheDocument()
  })
})

describe("PriorityBadge", () => {
  it("renders the priority label", () => {
    render(<PriorityBadge priority="LOW" />)
    expect(screen.getByText("Low")).toBeInTheDocument()
  })
})
