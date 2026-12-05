import { Button } from "./button.tsx";
import { useTheme } from "./theme.ts";

export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <Button variant="secondary" onClick={() => setTheme(next)} aria-label={`Switch to ${next} theme`}>
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </Button>
  );
}
