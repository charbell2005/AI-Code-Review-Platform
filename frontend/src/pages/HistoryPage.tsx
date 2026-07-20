import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { reviewAPI } from "@/services/api"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { TableSkeleton } from "@/components/Skeletons"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/Toast"
import { LANGUAGES } from "@/types"
import { Search, Trash2, Eye, Code2, GitCompareArrows } from "lucide-react"

export default function HistoryPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [language, setLanguage] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data, isLoading, error } = useQuery({
    queryKey: ["reviews", page, search, language],
    queryFn: () =>
      reviewAPI
        .list({ page, per_page: 12, search: search || undefined, language: language || undefined })
        .then((r) => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] })
      toast("Review deleted", "success")
    },
    onError: () => toast("Failed to delete review", "error"),
  })

  const reviews = data?.reviews || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / 12)

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold">Review History</h2>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search reviews..."
            className="pl-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={language} onValueChange={(v) => { setLanguage(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Languages" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Languages</SelectItem>
            {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        {selectedIds.size >= 2 && (
          <Button
            onClick={() => navigate(`/compare?ids=${Array.from(selectedIds).join(",")}`)}
            className="shrink-0"
          >
            <GitCompareArrows className="h-4 w-4 mr-2" />
            Compare ({selectedIds.size})
          </Button>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <div className="text-center py-12 text-destructive">
          <p>Failed to load reviews. Please try again.</p>
          <Button variant="outline" className="mt-4" onClick={() => queryClient.invalidateQueries({ queryKey: ["reviews"] })}>
            Retry
          </Button>
        </div>
      ) : reviews.length ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review: any) => (
              <Card key={review.id} className={`group hover:border-primary/50 transition-colors ${selectedIds.has(review.id) ? "border-primary" : ""}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3 mb-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(review.id)}
                      onChange={() => {
                        const next = new Set(selectedIds)
                        if (next.has(review.id)) next.delete(review.id)
                        else if (next.size < 5) next.add(review.id)
                        setSelectedIds(next)
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-primary"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium truncate">{review.title || "Untitled Review"}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(review.created_at).toLocaleDateString()} · {review.language}
                      </p>
                    </div>
                    {review.result && (
                      <Badge
                        variant={review.result.overall_score >= 70 ? "success" : review.result.overall_score >= 50 ? "warning" : "destructive"}
                      >
                        {review.result.overall_score}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-4">
                    {review.result?.summary || "Processing..."}
                  </p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{review.ai_model}</Badge>
                    <div className="flex-1" />
                    <Link to={`/review/${review.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("Delete this review?")) deleteMutation.mutate(review.id)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          <Code2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No reviews yet. Start by analyzing some code!</p>
          <Link to="/review">
            <Button className="mt-4">New Review</Button>
          </Link>
        </div>
      )}
    </div>
  )
}
