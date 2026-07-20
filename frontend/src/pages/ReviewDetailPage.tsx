import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { reviewAPI } from "@/services/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReviewDetailSkeleton } from "@/components/Skeletons"
import { DiffViewer } from "@/components/DiffViewer"
import { useToast } from "@/components/Toast"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import {
  AlertTriangle, Shield, Zap, Code2, RefreshCw,
  Download, Trash2, ArrowLeft, Lightbulb,
} from "lucide-react"

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-500/10 text-red-400 border-red-500/20",
  high: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  low: "bg-blue-500/10 text-blue-400 border-blue-500/20",
}

function ScoreCircle({ score }: { score: number }) {
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : score >= 40 ? "#f97316" : "#ef4444"
  return (
    <div className="relative flex items-center justify-center">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
        <circle
          cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${(score / 100) * 339.3} 339.3`}
          strokeLinecap="round" transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-bold">{score}</div>
        <div className="text-xs text-muted-foreground">/ 100</div>
      </div>
    </div>
  )
}

export default function ReviewDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: review, isLoading, error } = useQuery({
    queryKey: ["review", id],
    queryFn: () => reviewAPI.get(id!).then((r) => r.data),
    enabled: !!id,
  })

  const deleteMutation = useMutation({
    mutationFn: () => reviewAPI.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] })
      toast("Review deleted", "success")
      navigate("/history")
    },
    onError: () => toast("Failed to delete review", "error"),
  })

  const handleExport = async (format: string) => {
    if (!id) return
    try {
      const res = await reviewAPI.export(id, format)
      if (format === "json") {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `review-${id}.json`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === "markdown") {
        const blob = new Blob([res.data.markdown], { type: "text/markdown" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `review-${id}.md`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === "pdf") {
        const blob = new Blob([res.data], { type: "application/pdf" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `review-${id}.pdf`
        a.click()
        URL.revokeObjectURL(url)
      }
      toast(`Exported as ${format}`, "success")
    } catch {
      toast("Export failed", "error")
    }
  }

  if (isLoading) return <ReviewDetailSkeleton />

  if (error) {
    return (
      <div className="text-center py-12 space-y-4">
        <AlertTriangle className="h-12 w-12 text-destructive mx-auto" />
        <p className="text-muted-foreground">Failed to load review</p>
        <Button variant="outline" onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    )
  }

  if (!review) return <div className="text-center py-12 text-muted-foreground">Review not found</div>

  const result = review.result
  if (!result) return <div className="text-center py-12 text-muted-foreground">Results not available yet</div>

  const complexityData = [
    { name: "Cyclomatic", value: result.complexity?.cyclomatic_complexity || 0 },
    { name: "Maintainability", value: result.complexity?.maintainability_index || 0 },
    { name: "Readability", value: result.complexity?.readability_score || 0 },
  ]

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold">{review.title || "Code Review"}</h2>
          <p className="text-sm text-muted-foreground">
            {review.language} · {review.ai_model} · {new Date(review.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <Download className="h-4 w-4 mr-2" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("markdown")}>
            <Download className="h-4 w-4 mr-2" /> Markdown
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("json")}>
            <Download className="h-4 w-4 mr-2" /> JSON
          </Button>
          <Button variant="destructive" size="sm" onClick={() => deleteMutation.mutate()}>
            <Trash2 className="h-4 w-4 mr-2" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <ScoreCircle score={result.overall_score} />
            <div>
              <p className="text-sm text-muted-foreground">Quality Score</p>
              <Badge variant={result.overall_score >= 70 ? "success" : result.overall_score >= 50 ? "warning" : "destructive"}>
                {result.overall_score >= 70 ? "Good" : result.overall_score >= 50 ? "Fair" : "Needs Work"}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-8 w-8 text-orange-400" />
              <div>
                <p className="text-2xl font-bold">{result.bugs?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Bugs Found</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Shield className="h-8 w-8 text-red-400" />
              <div>
                <p className="text-2xl font-bold">{result.security_issues?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Security Issues</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Zap className="h-8 w-8 text-yellow-400" />
              <div>
                <p className="text-2xl font-bold">{result.processing_time_ms}ms</p>
                <p className="text-sm text-muted-foreground">Analysis Time</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">{result.summary}</p>
        </CardContent>
      </Card>

      <Tabs defaultValue="bugs" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="bugs">Bugs ({result.bugs?.length || 0})</TabsTrigger>
          <TabsTrigger value="security">Security ({result.security_issues?.length || 0})</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="complexity">Complexity</TabsTrigger>
          <TabsTrigger value="smells">Code Smells</TabsTrigger>
          <TabsTrigger value="practices">Best Practices</TabsTrigger>
          <TabsTrigger value="refactoring">Refactoring</TabsTrigger>
          <TabsTrigger value="docs">Documentation</TabsTrigger>
          <TabsTrigger value="suggestions">
            <Lightbulb className="h-3.5 w-3.5 mr-1" />
            Suggestions ({result.suggestions?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bugs" className="space-y-3">
          {result.bugs?.length ? result.bugs.map((bug: any, i: number) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className={SEVERITY_COLORS[bug.severity]}>
                    {bug.severity}
                  </Badge>
                  <div className="flex-1">
                    <p className="text-sm">{bug.explanation}</p>
                    {bug.line && <p className="text-xs text-muted-foreground mt-1">Line: {bug.line}</p>}
                    <p className="text-sm text-emerald-400 mt-2">Fix: {bug.suggested_fix}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No bugs found</p>}
        </TabsContent>

        <TabsContent value="security" className="space-y-3">
          {result.security_issues?.length ? result.security_issues.map((issue: any, i: number) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className={SEVERITY_COLORS[issue.severity]}>
                    {issue.severity}
                  </Badge>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{issue.type}</p>
                    <p className="text-sm text-muted-foreground mt-1">{issue.description}</p>
                    <p className="text-sm text-emerald-400 mt-2">{issue.recommendation}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No security issues found</p>}
        </TabsContent>

        <TabsContent value="performance" className="space-y-3">
          {result.performance?.length ? result.performance.map((perf: any, i: number) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className={SEVERITY_COLORS[perf.impact]}>
                    {perf.impact}
                  </Badge>
                  <div className="flex-1">
                    <p className="text-sm">{perf.issue}</p>
                    <p className="text-sm text-emerald-400 mt-2">{perf.suggestion}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No performance issues found</p>}
        </TabsContent>

        <TabsContent value="complexity">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Complexity Metrics</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={complexityData} dataKey="value" cx="50%" cy="50%" outerRadius={70} label>
                      <Cell fill="#ef4444" />
                      <Cell fill="#10b981" />
                      <Cell fill="#3b82f6" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{result.complexity?.notes || "N/A"}</p>
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Cyclomatic Complexity</span>
                    <span className="font-mono">{result.complexity?.cyclomatic_complexity}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Maintainability Index</span>
                    <span className="font-mono">{result.complexity?.maintainability_index}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Readability Score</span>
                    <span className="font-mono">{result.complexity?.readability_score}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="smells" className="space-y-3">
          {result.code_smells?.length ? result.code_smells.map((smell: any, i: number) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="secondary">{smell.type}</Badge>
                  <div className="flex-1">
                    <p className="text-sm">{smell.description}</p>
                    <p className="text-sm text-emerald-400 mt-2">{smell.suggestion}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No code smells found</p>}
        </TabsContent>

        <TabsContent value="practices" className="space-y-3">
          {result.best_practices?.length ? result.best_practices.map((bp: any, i: number) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge variant="secondary">{bp.principle}</Badge>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">{bp.description}</p>
                    <p className="text-sm text-emerald-400 mt-2">{bp.suggestion}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No suggestions</p>}
        </TabsContent>

        <TabsContent value="refactoring" className="space-y-4">
          {result.refactoring_suggestions?.length ? result.refactoring_suggestions.map((ref: any, i: number) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" /> {ref.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{ref.explanation}</p>
                <DiffViewer
                  original={review.code}
                  revised={ref.code || review.code}
                  title={ref.title}
                />
              </CardContent>
            </Card>
          )) : <p className="text-muted-foreground text-center py-8">No refactoring suggestions</p>}
        </TabsContent>

        <TabsContent value="docs">
          <Card>
            <CardHeader><CardTitle className="text-base">Documentation Assessment</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{result.documentation?.overall}</p>
              {result.documentation?.missing_docs?.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">Missing Documentation:</p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {result.documentation.missing_docs.map((d: string, i: number) => <li key={i}>{d}</li>)}
                  </ul>
                </div>
              )}
              {result.documentation?.suggested_documentation && (
                <div>
                  <p className="text-sm font-medium mb-2">Suggested Documentation:</p>
                  <pre className="rounded-md bg-muted p-4 text-sm overflow-x-auto">
                    <code>{result.documentation.suggested_documentation}</code>
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-3">
          {result.suggestions?.length ? result.suggestions.map((sug: any, i: number) => {
            const priorityColors: Record<string, string> = {
              P0: "bg-red-500/10 text-red-400 border-red-500/20",
              P1: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
              P2: "bg-blue-500/10 text-blue-400 border-blue-500/20",
            }
            const effortColors: Record<string, string> = {
              low: "text-green-400",
              medium: "text-yellow-400",
              high: "text-red-400",
            }
            return (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Badge variant="outline" className={priorityColors[sug.priority] || ""}>
                      {sug.priority}
                    </Badge>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{sug.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">{sug.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-xs text-muted-foreground">
                          Effort: <span className={effortColors[sug.effort] || ""}>{sug.effort}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Impact: <span className="font-medium">{sug.impact}</span>
                        </span>
                        {sug.category && (
                          <Badge variant="secondary" className="text-xs">{sug.category}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          }) : <p className="text-muted-foreground text-center py-8">No suggestions available</p>}
        </TabsContent>
      </Tabs>
    </div>
  )
}
