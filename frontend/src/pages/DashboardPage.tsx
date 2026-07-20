import { useQuery } from "@tanstack/react-query"
import { reviewAPI } from "@/services/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { DashboardSkeleton } from "@/components/Skeletons"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts"
import { Code2, Shield, TrendingUp, FileCode } from "lucide-react"
import { Link } from "react-router-dom"

const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316", "#84cc16"]

export default function DashboardPage() {
  const { data: reviewsData, isLoading, error } = useQuery({
    queryKey: ["reviews"],
    queryFn: () => reviewAPI.list({ page: 1, per_page: 100 }).then((r) => r.data),
  })

  const reviews = reviewsData?.reviews || []
  const total = reviewsData?.total || 0

  const completedReviews = reviews.filter((r: any) => r.status === "completed" && r.result)
  const avgScore = completedReviews.length
    ? Math.round(completedReviews.reduce((s: number, r: any) => s + (r.result?.overall_score || 0), 0) / completedReviews.length)
    : 0

  const totalSecurityIssues = completedReviews.reduce(
    (s: number, r: any) => s + (r.result?.security_issues?.length || 0), 0
  )

  const languageCounts: Record<string, number> = {}
  reviews.forEach((r: any) => {
    languageCounts[r.language] = (languageCounts[r.language] || 0) + 1
  })
  const languageData = Object.entries(languageCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  const scoreData = completedReviews.slice(0, 10).map((r: any) => ({
    score: r.result?.overall_score || 0,
    title: (r.title || r.language).slice(0, 15),
  })).reverse()

  if (isLoading) return <DashboardSkeleton />

  if (error) {
    return (
      <div className="text-center py-12 space-y-4">
        <p className="text-muted-foreground">Failed to load dashboard</p>
        <Link to="/review"><Button>New Review</Button></Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <Link to="/review">
          <Button><Code2 className="h-4 w-4 mr-2" /> New Review</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<FileCode className="h-5 w-5 text-emerald-400" />} title="Total Reviews" value={total} />
        <StatCard icon={<TrendingUp className="h-5 w-5 text-blue-400" />} title="Avg Quality Score" value={`${avgScore}/100`} />
        <StatCard icon={<Code2 className="h-5 w-5 text-purple-400" />} title="Languages Analyzed" value={Object.keys(languageCounts).length} />
        <StatCard icon={<Shield className="h-5 w-5 text-yellow-400" />} title="Security Issues" value={totalSecurityIssues} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Languages Distribution</CardTitle></CardHeader>
          <CardContent>
            {languageData.length ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={languageData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {languageData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No data yet</p>
                <Link to="/review"><Button variant="outline" className="mt-2" size="sm">Create Review</Button></Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent Scores</CardTitle></CardHeader>
          <CardContent>
            {scoreData.length ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={scoreData}>
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No data yet</p>
                <Link to="/review"><Button variant="outline" className="mt-2" size="sm">Create Review</Button></Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatCard({ icon, title, value }: { icon: React.ReactNode; title: string; value: number | string }) {
  return (
    <Card className="animate-fade-in">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
          <div className="rounded-full bg-muted p-3">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}
