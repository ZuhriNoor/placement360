import { createRoot } from "react-dom/client";
import "./index.css";

const rootEl = document.getElementById("root")!;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  createRoot(rootEl).render(
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-lg border border-border bg-card p-6 space-y-3">
        <h1 className="text-xl font-bold text-primary">Missing Environment Variables</h1>
        <p className="text-sm text-muted-foreground">
          Please configure <code className="text-foreground">VITE_SUPABASE_URL</code> and{" "}
          <code className="text-foreground">VITE_SUPABASE_ANON_KEY</code> in your{" "}
          <code className="text-foreground">.env</code> file, then restart the dev server.
        </p>
      </div>
    </div>
  );
} else {
  import("./App.tsx").then(({ default: App }) => {
    createRoot(rootEl).render(<App />);
  });
}
