import axios from 'axios'

const n8nBaseUrl = import.meta.env.VITE_N8N_BASE_URL
const n8nApiKey = import.meta.env.VITE_N8N_API_KEY

export const n8nClient = axios.create({
  baseURL: n8nBaseUrl,
  headers: {
    'Content-Type': 'application/json',
    ...(n8nApiKey && { 'X-N8N-API-KEY': n8nApiKey }),
  },
})

/**
 * Trigger an n8n webhook
 * @param webhookPath - The webhook path defined in n8n (e.g., '/webhook/my-flow')
 * @param payload - Data to send to the workflow
 */
export async function triggerWebhook<T = unknown>(
  webhookPath: string,
  payload?: Record<string, unknown>
): Promise<T> {
  const response = await n8nClient.post<T>(webhookPath, payload ?? {})
  return response.data
}
