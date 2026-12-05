import { useSyncExternalStore } from "react";
import { ThemeToggle } from "./design/theme-toggle.tsx";
import { CataloguePage } from "./pages/catalogue.tsx";
import { HomePage } from "./pages/home.tsx";

// Hash routing until the app has enough pages to need a router (a dependency decision for Karen).
function subscribeHash(cb: () => void): () => void {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function App() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-4 p-4 md:gap-6 md:p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Pedo Clinic</h1>
        <nav className="flex items-center gap-4">
          <a className="text-primary underline" href="#/">
            Home
          </a>
          <a className="text-primary underline" href="#/catalogue">
            Catalogue
          </a>
          <ThemeToggle />
        </nav>
      </header>
      <main>{hash === "#/catalogue" ? <CataloguePage /> : <HomePage />}</main>
    </div>
  );
}
