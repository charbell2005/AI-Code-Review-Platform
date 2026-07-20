import { useState } from "react"
import { cn } from "@/lib/utils"
import { ChevronDown, ChevronUp } from "lucide-react"

interface DiffViewerProps {
  original: string
  revised: string
  language?: string
  title?: string
}

function computeDiff(oldLines: string[], newLines: string[]): DiffLine[] {
  const result: DiffLine[] = []
  const maxLen = Math.max(oldLines.length, newLines.length)

  for (let i = 0; i < maxLen; i++) {
    const oldLine = oldLines[i]
    const newLine = newLines[i]

    if (oldLine === undefined) {
      result.push({ type: "added", content: newLine, oldNum: null, newNum: i + 1 })
    } else if (newLine === undefined) {
      result.push({ type: "removed", content: oldLine, oldNum: i + 1, newNum: null })
    } else if (oldLine.trim() !== newLine.trim()) {
      result.push({ type: "removed", content: oldLine, oldNum: i + 1, newNum: null })
      result.push({ type: "added", content: newLine, oldNum: null, newNum: i + 1 })
    } else {
      result.push({ type: "context", content: oldLine, oldNum: i + 1, newNum: i + 1 })
    }
  }
  return result
}

interface DiffLine {
  type: "added" | "removed" | "context"
  content: string
  oldNum: number | null
  newNum: number | null
}

export function DiffViewer({ original, revised, title }: DiffViewerProps) {
  const [expanded, setExpanded] = useState(true)
  const oldLines = original.split("\n")
  const newLines = revised.split("\n")
  const diff = computeDiff(oldLines, newLines)

  const added = diff.filter((l) => l.type === "added").length
  const removed = diff.filter((l) => l.type === "removed").length

  return (
    <div className="rounded-lg border overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full px-4 py-2 bg-muted/50 hover:bg-muted transition-colors text-sm"
      >
        <span className="font-medium">{title || "Code Diff"}</span>
        <div className="flex items-center gap-3">
          <span className="text-xs text-emerald-400">+{added}</span>
          <span className="text-xs text-red-400">-{removed}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>
      {expanded && (
        <div className="overflow-x-auto text-sm font-mono">
          {diff.map((line, i) => (
            <div
              key={i}
              className={cn(
                "flex border-b border-border/50",
                line.type === "added" && "bg-emerald-500/10",
                line.type === "removed" && "bg-red-500/10"
              )}
            >
              <span className="w-12 shrink-0 text-right pr-2 py-0.5 text-muted-foreground text-xs select-none border-r">
                {line.oldNum ?? ""}
              </span>
              <span className="w-12 shrink-0 text-right pr-2 py-0.5 text-muted-foreground text-xs select-none border-r">
                {line.newNum ?? ""}
              </span>
              <span
                className={cn(
                  "w-6 shrink-0 text-center py-0.5 text-xs select-none",
                  line.type === "added" && "text-emerald-400",
                  line.type === "removed" && "text-red-400"
                )}
              >
                {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
              </span>
              <pre className="px-3 py-0.5 whitespace-pre-wrap break-all">{line.content}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
