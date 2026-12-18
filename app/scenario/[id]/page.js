import { Suspense } from "react";
import ScenarioView from "./ScenarioView";

export default function ScenarioPage() {
  return (
    <Suspense fallback={<p style={{ padding: 24 }}>Loading...</p>}>
      <ScenarioView />
    </Suspense>
  );
}