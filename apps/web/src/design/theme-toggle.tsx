import { Button } from "./button.tsx";
import { useTheme } from "./theme.ts";

/** Light and dark switch. Labels come from the screen (the kit has no words of its own). */
export function ThemeToggle({ light, dark }: { light: string; dark: string }) {
  const [theme, setTheme] = useTheme();
  return (
    <div role="group" className="flex gap-2">
      <Button variant={theme === "light" ? "primary" : "secondary"} onClick={() => setTheme("light")}>
        {light}
      </Button>
      <Button variant={theme === "dark" ? "primary" : "secondary"} onClick={() => setTheme("dark")}>
        {dark}
      </Button>
    </div>
  );
}
