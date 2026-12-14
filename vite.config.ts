import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

/** Serves the Vercel functions in /api during `npm run dev`, so Nish AI works locally too. */
function devApi(): Plugin {
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ""))
      server.middlewares.use("/api/nish-ai", async (req, res) => {
        try {
          const mod = await server.ssrLoadModule("/api/nish-ai.ts")
          const handler = mod[req.method ?? "GET"] as ((r: Request) => Promise<Response>) | undefined
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const controller = new AbortController()
          res.on("close", () => !res.writableFinished && controller.abort())
          const response = await handler(
            new Request(`http://localhost${req.originalUrl ?? req.url}`, {
              method: req.method,
              headers: req.headers as Record<string, string>,
              body: chunks.length ? Buffer.concat(chunks) : undefined,
              signal: controller.signal,
            }),
          )
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          if (!response.body) return res.end()
          for await (const chunk of response.body) res.write(chunk)
          res.end()
        } catch (err) {
          server.ssrFixStacktrace(err as Error)
          console.error(err)
          res.statusCode = 500
          res.end(JSON.stringify({ error: "Dev API error" }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
  build: {
    target: "es2020",
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        // Long-lived library chunks: they change rarely, so browsers keep them cached between deploys.
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 30 },
            { name: "supabase", test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
            { name: "charts", test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|es-toolkit|immer|redux|@reduxjs|reselect)[\\/]/, priority: 20 },
            { name: "vendor", test: /node_modules[\\/](@tanstack|sonner|zustand|clsx|tailwind-merge)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
