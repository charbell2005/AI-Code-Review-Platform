import { useEffect, useState } from "react"
import { rulesAPI } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Trash2, Plus, ToggleLeft, ToggleRight, Pencil } from "lucide-react"

interface ReviewRule {
  id: string
  title: string
  description: string
  severity: string
  is_active: boolean
  created_at: string
}

const severityColors: Record<string, string> = {
  low: "bg-blue-100 text-blue-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
}

export default function RulesPage() {
  const [rules, setRules] = useState<ReviewRule[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [severity, setSeverity] = useState("medium")
  const [saving, setSaving] = useState(false)

  const fetchRules = async () => {
    try {
      const res = await rulesAPI.list()
      setRules(res.data)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRules() }, [])

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) return
    setSaving(true)
    try {
      if (editingId) {
        const res = await rulesAPI.update(editingId, { title, description, severity })
        setRules(rules.map(r => r.id === editingId ? res.data : r))
      } else {
        const res = await rulesAPI.create({ title, description, severity })
        setRules([res.data, ...rules])
      }
      resetForm()
    } catch {
      // ignore
    } finally {
      setSaving(false)
    }
  }

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setSeverity("medium")
    setShowForm(false)
    setEditingId(null)
  }

  const handleEdit = (rule: ReviewRule) => {
    setTitle(rule.title)
    setDescription(rule.description)
    setSeverity(rule.severity)
    setEditingId(rule.id)
    setShowForm(true)
  }

  const handleToggle = async (id: string) => {
    const res = await rulesAPI.toggle(id)
    setRules(rules.map(r => r.id === id ? res.data : r))
  }

  const handleDelete = async (id: string) => {
    await rulesAPI.delete(id)
    setRules(rules.filter(r => r.id !== id))
  }

  if (loading) {
    return <div className="flex justify-center py-12 text-muted-foreground">Loading rules...</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Custom Review Rules</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Define criteria that are injected into every AI review for your account.
          </p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(!showForm) }}>
          <Plus className="h-4 w-4 mr-2" />
          New Rule
        </Button>
      </div>

      {showForm && (
        <div className="border rounded-lg p-4 space-y-4 bg-card">
          <h3 className="font-semibold">{editingId ? "Edit Rule" : "New Rule"}</h3>
          <Input
            placeholder="Rule title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            placeholder="Describe what this rule checks for (min 10 characters)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Severity:</label>
            {["low", "medium", "high", "critical"].map(s => (
              <Button
                key={s}
                variant={severity === s ? "default" : "outline"}
                size="sm"
                onClick={() => setSeverity(s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSubmit} disabled={saving || !title.trim() || description.trim().length < 10}>
              {saving ? "Saving..." : editingId ? "Update" : "Create"}
            </Button>
            <Button variant="ghost" onClick={resetForm}>Cancel</Button>
          </div>
        </div>
      )}

      {rules.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>No custom rules yet.</p>
          <p className="text-sm mt-1">Create rules to customize what the AI checks in your code reviews.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map(rule => (
            <div key={rule.id} className={`border rounded-lg p-4 bg-card ${!rule.is_active ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{rule.title}</h3>
                    <Badge className={severityColors[rule.severity] || ""}>{rule.severity}</Badge>
                    {!rule.is_active && <Badge variant="outline">Disabled</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{rule.description}</p>
                </div>
                <div className="flex items-center gap-1 ml-4 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => handleToggle(rule.id)}>
                    {rule.is_active ? <ToggleRight className="h-5 w-5 text-green-500" /> : <ToggleLeft className="h-5 w-5" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleEdit(rule)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(rule.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
