import { Card } from "../design/card.tsx";
import { useHealth } from "../hooks/use-health.ts";

export function HomePage() {
  const health = useHealth();
  let status = "Checking the server…";
  if (health.isSuccess) status = `Server is up (${new Date(health.data.time).toLocaleTimeString()}).`;
  if (health.isError) status = `Server not reachable: ${health.error.message}`;
  return (
    <Card title="Foundation">
      <p className="text-text-muted">Clinic features come after the requirements are agreed.</p>
      <p className="mt-2" role="status">
        {status}
      </p>
    </Card>
  );
}
