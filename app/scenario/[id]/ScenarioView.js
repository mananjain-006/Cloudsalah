"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Results from "@/app/Results";

export default function ScenarioView() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/scenarios/" + id)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setScenario(data);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  return (
    <main style={{ padding: 24, maxWidth: 900 }}>
      <Link href="/">Back to the advisor</Link>
      {error && <p style={{ color: "red" }}>Error: {error}</p>}
      {!scenario && !error && <p>Loading...</p>}
      {scenario && (
        <>
          <h1>{scenario.name}</h1>
          <p>
            Users: {scenario.input.users} | Storage: {scenario.input.storageGb} GB | Data out:{" "}
            {scenario.input.dataOutGb} GB | OS control: {scenario.input.osControl ? "yes" : "no"} |
            Data on campus: {scenario.input.dataOnCampus ? "yes" : "no"}
          </p>
          <Results result={scenario.result} />
        </>
      )}
    </main>
  );
}