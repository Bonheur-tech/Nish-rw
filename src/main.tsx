import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import { isSupabaseConfigured } from "./lib/supabase"
import "./index.css"

function MissingConfig() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 560, margin: "15vh auto", padding: 24, lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 22, marginBottom: 12 }}>Supabase is not configured</h1>
      <p>
        Create a <code>.env</code> file in the project root (next to <code>package.json</code>) with:
      </p>
      <pre style={{ background: "#f3f4f6", padding: 12, borderRadius: 8, overflowX: "auto" }}>
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
      </pre>
      <p>
        Find both values in your Supabase dashboard under Project Settings → API, then restart <code>npm run dev</code>.
      </p>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isSupabaseConfigured ? <App /> : <MissingConfig />}
  </StrictMode>
)
