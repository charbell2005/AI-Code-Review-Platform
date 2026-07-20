export interface User {
  id: string
  email: string
  username: string
  is_active: boolean
  is_verified: boolean
  is_admin: boolean
  created_at: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface Review {
  id: string
  title: string | null
  code: string
  language: string
  ai_model: string
  ai_provider: string
  status: string
  created_at: string
  result: ReviewResult | null
}

export interface ReviewResult {
  id: string
  overall_score: number
  summary: string
  bugs: Bug[]
  security_issues: SecurityIssue[]
  performance: PerformanceIssue[]
  complexity: Complexity
  code_smells: CodeSmell[]
  best_practices: BestPractice[]
  refactoring_suggestions: RefactoringSuggestion[]
  documentation: Documentation
  tokens_used: number
  processing_time_ms: number
  created_at: string
}

export interface Bug {
  severity: "critical" | "high" | "medium" | "low"
  line?: string
  explanation: string
  suggested_fix: string
}

export interface SecurityIssue {
  type: string
  severity: "critical" | "high" | "medium" | "low"
  line?: string
  description: string
  recommendation: string
}

export interface PerformanceIssue {
  issue: string
  line?: string
  impact: "low" | "medium" | "high"
  suggestion: string
}

export interface Complexity {
  cyclomatic_complexity: number
  maintainability_index: number
  readability_score: number
  notes: string
}

export interface CodeSmell {
  type: string
  description: string
  line?: string
  suggestion: string
}

export interface BestPractice {
  principle: string
  description: string
  suggestion: string
}

export interface RefactoringSuggestion {
  title: string
  explanation: string
  code: string
}

export interface Documentation {
  overall: string
  missing_docs: string[]
  suggested_documentation: string
}

export interface AdminStats {
  total_users: number
  total_reviews: number
  total_ai_usage_tokens: number
  total_api_cost: number
  most_used_languages: { language: string; count: number }[]
  recent_reviews_count: number
  active_users_count: number
}

export interface UploadResponse {
  id: string
  filename: string
  file_size: number
  content: string
}

export const LANGUAGES = [
  "Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "Go", "Rust", "PHP"
] as const

export type Language = (typeof LANGUAGES)[number]
