import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { reviewAPI } from "@/services/api"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowUp, ArrowDown, Minus } from "lucide-react"

interface Review {
  id: string
  title: string | null
  language: string
  ai_model: string
  status: string
  created_at: string
  result?: {
    overall_score: number
    summary: string
    bugs: any[]
    security_issues: any[]
    performance: any[]
    code_smells: any[]
    best_practices: any[]
    suggestions: any[]
  }
}

interface Diff {
  review_a: { id: string; title: string; language: string; score: number }
  review_b: { id: string; title: string; language: string; score: number }
  score_delta: number
  findings_delta: { bugs: number; security: number; performance: number }
}

function ScoreBar({ score, max = 100 }: { score: number; max?: number }) {
  const color = score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-500" : "bg-red-500"
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${(score / max) * 100}%` }} />
      </div>
      <span className="text-sm font-mono font-bold w-8 text-right">{score}</span>
    </div>
  )
}

function DeltaBadge({ value, invert }: { value: number; invert?: boolean }) {
  const isGood = invert ? value < 0 : value > 0
  const isBad = invert ? value > 0 : value < 0
  if (value === 0) return <span className="text-muted-foreground flex items-center gap-1"><Minus className="h-3 w-3" />0</span>
  return (
    <span className={`flex items-center gap-1 font-bold ${isGood ? "text-green-600" : isBad ? "text-red-600" : "text-muted-foreground"}`}>
      {value > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
      {value > 0 ? "+" : ""}{value}
    </span>
  )
}

export default function ComparePage() {
  const [searchParams] = useSearchParams()
  const [reviews, setReviews] = useState<Review[]>([])
  const [diffs, setDiffs] = useState<Diff[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const ids = searchParams.get("ids")
    if (!ids) {
      setLoading(false)
      return
    }
    const idList = ids.split(",").filter(Boolean)
    if (idList.length < 2) {
      setError("Select at least 2 reviews to compare")
      setLoading(false)
      return
    }
    reviewAPI.compare(idList)
      .then(res => {
        setReviews(res.data.reviews)
        setDiffs(res.data.diffs)
      })
      .catch(() => setError("Failed to load comparison"))
      .finally(() => setLoading(false))
  }, [searchParams])

  if (loading) return <div className="flex justify-center py-12 text-muted-foreground">Loading comparison...</div>

  if (error) return <div className="flex justify-center py-12 text-destructive">{error}</div>

  if (!searchParams.get("ids")) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No reviews selected for comparison.</p>
        <p className="text-sm mt-1">Go to History, select 2-5 reviews, and click Compare.</p>
      </div>
    )
  }

  if (reviews.length < 2) {
    return <div className="text-center py-12 text-muted-foreground">Need at least 2 reviews to compare.</div>
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Review Comparison</h1>

      {/* Score overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reviews.map(r => (
          <Card key={r.id} className="p-4">
            <h3 className="font-semibold truncate">{r.title || "Untitled"}</h3>
            <p className="text-xs text-muted-foreground mb-3">{r.language} &middot; {r.ai_model}</p>
            <ScoreBar score={r.result?.overall_score ?? 0} />
          </Card>
        ))}
      </div>

      {/* Diff details */}
      {diffs.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Differences</h2>
          {diffs.map((d, i) => (
            <Card key={i} className="p-4">
              <div className="flex items-center gap-4 mb-3">
                <span className="text-sm font-medium truncate max-w-[200px]">{d.review_a.title || "Untitled"}</span>
                <span className="text-muted-foreground">vs</span>
                <span className="text-sm font-medium truncate max-w-[200px]">{d.review_b.title || "Untitled"}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Score</p>
                  <DeltaBadge value={d.score_delta} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Bugs</p>
                  <DeltaBadge value={d.findings_delta.bugs} invert />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Security</p>
                  <DeltaBadge value={d.findings_delta.security} invert />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Performance</p>
                  <DeltaBadge value={d.findings_delta.performance} invert />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Side-by-side findings */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Findings by Review</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map(r => (
            <Card key={r.id} className="p-4">
              <h3 className="font-semibold mb-3 truncate">{r.title || "Untitled"}</h3>
              {r.result ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bugs</span>
                    <Badge variant="outline">{r.result.bugs?.length ?? 0}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Security Issues</span>
                    <Badge variant="outline">{r.result.security_issues?.length ?? 0}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Performance</span>
                    <Badge variant="outline">{r.result.performance?.length ?? 0}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Code Smells</span>
                    <Badge variant="outline">{r.result.code_smells?.length ?? 0}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Best Practices</span>
                    <Badge variant="outline">{r.result.best_practices?.length ?? 0}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Suggestions</span>
                    <Badge variant="outline">{r.result.suggestions?.length ?? 0}</Badge>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No result available</p>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
