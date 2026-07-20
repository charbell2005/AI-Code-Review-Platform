import { useQuery } from "@tanstack/react-query"
import { adminAPI } from "@/services/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCardSkeleton } from "@/components/Skeletons"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts"
import { Users, FileCode, Coins, Activity } from "lucide-react"

export default function AdminPage() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => adminAPI.getStats().then((r) => r.data),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">Admin Panel</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Admin access required or failed to load stats</p>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold">Admin Panel</h2>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Users className="h-5 w-5 text-blue-400" />} title="Total Users" value={stats.total_users} />
        <StatCard icon={<FileCode className="h-5 w-5 text-emerald-400" />} title="Total Reviews" value={stats.total_reviews} />
        <StatCard icon={<Activity className="h-5 w-5 text-purple-400" />} title="AI Tokens Used" value={stats.total_ai_usage_tokens.toLocaleString()} />
        <StatCard icon={<Coins className="h-5 w-5 text-yellow-400" />} title="API Cost" value={`$${stats.total_api_cost.toFixed(2)}`} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most Used Languages</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.most_used_languages?.length ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={stats.most_used_languages}>
                  <XAxis dataKey="language" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-center py-8">No data yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Active Users</span>
              <span className="font-medium">{stats.active_users_count}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Reviews (Last 7 Days)</span>
              <span className="font-medium">{stats.recent_reviews_count}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Avg Tokens per Review</span>
              <span className="font-medium">
                {stats.total_reviews ? Math.round(stats.total_ai_usage_tokens / stats.total_reviews).toLocaleString() : 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Avg Cost per Review</span>
              <span className="font-medium">
                ${stats.total_reviews ? (stats.total_api_cost / stats.total_reviews).toFixed(4) : "0.00"}
              </span>
            </div>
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
