import axios from "axios"

const API_BASE = "/api"

const api = axios.create({
  baseURL: API_BASE,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      const refreshToken = localStorage.getItem("refresh_token")
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE}/auth/refresh`, {
            refresh_token: refreshToken,
          })
          localStorage.setItem("access_token", res.data.access_token)
          localStorage.setItem("refresh_token", res.data.refresh_token)
          originalRequest.headers.Authorization = `Bearer ${res.data.access_token}`
          return api(originalRequest)
        } catch {
          localStorage.removeItem("access_token")
          localStorage.removeItem("refresh_token")
          window.location.href = "/login"
        }
      }
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  refresh: (refreshToken: string) =>
    api.post("/auth/refresh", { refresh_token: refreshToken }),
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password", { email }),
  resetPassword: (token: string, new_password: string) =>
    api.post("/auth/reset-password", { token, new_password }),
}

export const userAPI = {
  getMe: () => api.get("/users/me"),
}

export const reviewAPI = {
  create: (data: { title?: string; code: string; language: string; ai_model?: string; ai_provider?: string }) =>
    api.post("/reviews/", data),
  list: (params: { page?: number; per_page?: number; language?: string; search?: string }) =>
    api.get("/reviews/", { params }),
  get: (id: string) => api.get(`/reviews/${id}`),
  delete: (id: string) => api.delete(`/reviews/${id}`),
  explain: (data: { code: string; language: string; ai_model?: string; ai_provider?: string }) =>
    api.post("/reviews/explain", data),
  export: (id: string, format: string) => api.get(`/reviews/${id}/export/${format}`),
  compare: (ids: string[]) => api.get("/reviews/compare", { params: { ids: ids.join(",") } }),
}

export const rulesAPI = {
  list: () => api.get("/rules/"),
  create: (data: { title: string; description: string; severity: string }) =>
    api.post("/rules/", data),
  update: (id: string, data: { title: string; description: string; severity: string }) =>
    api.put(`/rules/${id}`, data),
  toggle: (id: string) => api.patch(`/rules/${id}/toggle`),
  delete: (id: string) => api.delete(`/rules/${id}`),
}

export const streamAPI = {
  review: async function* (data: {
    title?: string; code: string; language: string; ai_model?: string; ai_provider?: string
  }) {
    const token = localStorage.getItem("access_token")
    const response = await fetch(`${API_BASE}/stream/review`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(data),
    })

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) return

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value)
      const lines = chunk.split("\n")
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6)
          if (data === "[DONE]") return
          try {
            yield JSON.parse(data)
          } catch {
            // skip invalid JSON
          }
        }
      }
    }
  },
}

export const uploadAPI = {
  upload: (files: File[]) => {
    const formData = new FormData()
    files.forEach((file) => formData.append("files", file))
    return api.post("/upload/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
  },
}

export const adminAPI = {
  getStats: () => api.get("/admin/stats"),
}

export default api
