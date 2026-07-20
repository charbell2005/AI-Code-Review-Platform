import { useState, useRef, useCallback, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import Editor from "@monaco-editor/react"
import { streamAPI, uploadAPI } from "@/services/api"
import { useToast } from "@/components/Toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LANGUAGES } from "@/types"
import {
  Code2, Upload, Loader2, CheckCircle2, AlertTriangle,
  Shield, Zap, Brain, FileCode, RotateCcw,
} from "lucide-react"

const MODELS = [
  { value: "gpt-4o", label: "GPT-4o (OpenAI)" },
  { value: "gpt-4o-mini", label: "GPT-4o Mini (OpenAI)" },
  { value: "mock", label: "Mock (Demo)" },
]

interface StreamProgress {
  status: string
  message?: string
  score?: number
  review_id?: string
  count?: number
  processing_time_ms?: number
}

const STEPS = [
  { key: "started", label: "Initializing", icon: Brain },
  { key: "scoring", label: "Analyzing", icon: Brain },
  { key: "score", label: "Scoring", icon: Zap },
  { key: "bugs", label: "Bug Detection", icon: AlertTriangle },
  { key: "security", label: "Security Audit", icon: Shield },
  { key: "performance", label: "Performance", icon: Zap },
  { key: "smells", label: "Code Smells", icon: FileCode },
  { key: "complexity", label: "Complexity", icon: RotateCcw },
  { key: "practices", label: "Best Practices", icon: CheckCircle2 },
  { key: "refactoring", label: "Refactoring", icon: RotateCcw },
  { key: "documentation", label: "Docs Check", icon: FileCode },
  { key: "complete", label: "Done", icon: CheckCircle2 },
]

function ProgressTracker({ currentStatus, score }: { currentStatus: string; score?: number }) {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStatus)
  return (
    <div className="space-y-2">
      {STEPS.map((step, i) => {
        const isDone = i < currentIdx || currentStatus === "complete"
        const isCurrent = i === currentIdx && currentStatus !== "complete"
        const Icon = step.icon
        return (
          <div key={step.key} className={`flex items-center gap-3 text-sm transition-all duration-300 ${
            isDone ? "text-emerald-400" : isCurrent ? "text-primary" : "text-muted-foreground/40"
          }`}>
            {isDone ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : isCurrent ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <div className="h-4 w-4 rounded-full border border-muted-foreground/20 shrink-0" />
            )}
            <span className="flex-1">{step.label}</span>
            {isCurrent && step.key === "score" && score !== undefined && (
              <span className="font-mono text-xs">{score}/100</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ReviewPage() {
  const [code, setCode] = useState("")
  const [language, setLanguage] = useState("Python")
  const [title, setTitle] = useState("")
  const [model, setModel] = useState("mock")
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamStatus, setStreamStatus] = useState("")
  const [streamScore, setStreamScore] = useState<number | undefined>()
  const abortRef = useRef<AbortController | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { toast } = useToast()

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    try {
      const res = await uploadAPI.upload(Array.from(files))
      const uploaded = res.data
      if (uploaded.length > 0) {
        setCode(uploaded.map((f: any) => `// File: ${f.filename}\n${f.content}`).join("\n\n"))
        const ext = uploaded[0].filename.split(".").pop()
        const langMap: Record<string, string> = {
          py: "Python", java: "Java", js: "JavaScript", ts: "TypeScript",
          cpp: "C++", cs: "C#", go: "Go", rs: "Rust", php: "PHP",
        }
        if (langMap[ext || ""]) setLanguage(langMap[ext || ""])
        toast(`Uploaded ${uploaded.length} file(s)`, "success")
      }
    } catch {
      toast("File upload failed.", "error")
    }
    e.target.value = ""
  }, [toast])

  const handleSubmit = useCallback(async () => {
    if (!code.trim()) {
      toast("Please paste or upload some code first.", "info")
      return
    }
    setIsStreaming(true)
    setStreamStatus("started")
    setStreamScore(undefined)
    abortRef.current = new AbortController()

    const prov = model.includes("gpt") ? "openai" : model === "mock" ? "mock" : "ollama"
    let finalReviewId: string | null = null

    try {
      const stream = streamAPI.review({
        title: title || undefined,
        code,
        language,
        ai_model: model,
        ai_provider: prov,
      })

      for await (const event of stream) {
        if (event.status) {
          setStreamStatus(event.status)
        }
        if (event.score !== undefined) {
          setStreamScore(event.score)
        }
        if (event.review_id) {
          finalReviewId = event.review_id
        }
        if (event.status === "complete") {
          toast("Code review completed!", "success")
          navigate(`/review/${event.review_id || finalReviewId}`)
          return
        }
        if (event.status === "error") {
          toast(event.message || "Analysis failed", "error")
          setIsStreaming(false)
          return
        }
      }
      if (finalReviewId) {
        toast("Code review completed!", "success")
        navigate(`/review/${finalReviewId}`)
      }
    } catch {
      toast("Streaming failed. Falling back to standard analysis...", "error")
      setIsStreaming(false)
    }
  }, [code, language, title, model, navigate, toast])

  const handleCancel = () => {
    abortRef.current?.abort()
    setIsStreaming(false)
    setStreamStatus("")
    toast("Analysis cancelled", "info")
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl">
      <h2 className="text-2xl font-bold">New Code Review</h2>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Code Input</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isStreaming}>
                    <Upload className="h-4 w-4 mr-2" /> Upload
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    accept=".py,.java,.js,.ts,.jsx,.tsx,.cpp,.c,.h,.cs,.go,.rs,.php,.rb,.swift,.kt"
                    onChange={handleFileUpload}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Editor
                height="400px"
                language={language.toLowerCase()}
                value={code}
                onChange={(v) => setCode(v || "")}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 10 },
                  readOnly: isStreaming,
                }}
              />
            </CardContent>
          </Card>

          {!code && (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-muted-foreground">
                <Code2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Paste your code above or upload files to get started</p>
                <p className="text-xs mt-2">Tip: Press Ctrl+Enter to analyze</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Title (optional)</Label>
                <Input
                  placeholder="My code review"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={isStreaming}
                />
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage} disabled={isStreaming}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>AI Model</Label>
                <Select value={model} onValueChange={setModel} disabled={isStreaming}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MODELS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {isStreaming && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-4">
                <ProgressTracker currentStatus={streamStatus} score={streamScore} />
              </CardContent>
            </Card>
          )}

          {isStreaming ? (
            <Button variant="destructive" className="w-full" size="lg" onClick={handleCancel}>
              Cancel Analysis
            </Button>
          ) : (
            <Button
              className="w-full"
              size="lg"
              onClick={handleSubmit}
              disabled={!code.trim()}
            >
              <Code2 className="h-4 w-4 mr-2" /> Analyze Code
            </Button>
          )}

          <p className="text-xs text-center text-muted-foreground">
            Keyboard shortcut: Ctrl + Enter
          </p>
        </div>
      </div>
    </div>
  )
}
