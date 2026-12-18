"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const rupees = (n) => "₹" + n.toLocaleString("en-IN");

async function loadScenario(id) {
  const res = await fetch("/api/scenarios/" + id);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

const cheapestLabel = (r) => r.options.find((o) => o.key === r.cheapest).label;

export default function ComparePage() {
  const [list, setList] = useState([]);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => res.json())
      .then((data) => setList(data.scenarios || []))
      .catch(() => setError("Could not load saved scenarios"));
  }, []);

  async function compare() {
    setError("");
    setA(null);
    setB(null);
    if (!idA || !idB) {
      setError("Pick two scenarios to compare");
      return;
    }
    try {
      const [x, y] = await Promise.all([loadScenario(idA), loadScenario(idB)]);
      setA(x);
      setB(y);
    } catch (err) {
      setError(err.message);
    }
  }

  const rows =
    a && b
      ? [
          ["Users", a.input.users, b.input.users],
          ["Storage (GB)", a.input.storageGb, b.input.storageGb],
          ["Data out (GB)", a.input.dataOutGb, b.input.dataOutGb],
          ["Peak traffic (req/s)", a.result.peakRps, b.result.peakRps],
          ...a.result.options.map((o, i) => [
            o.label + " total",
            rupees(o.total),
            rupees(b.result.options[i].total),
          ]),
          ["Cheapest option", cheapestLabel(a.result), cheapestLabel(b.result)],
          ["Service model", a.result.recommendation.serviceModel, b.result.recommendation.serviceModel],
          ["Deployment model", a.result.recommendation.deploymentModel, b.result.recommendation.deploymentModel],
          ["Waste with fixed capacity", a.result.simulation.wastePercent + "%", b.result.simulation.wastePercent + "%"],
          ["Money saved by scaling", rupees(a.result.simulation.saved), rupees(b.result.simulation.saved)],
          ["SLA breach hours", a.result.simulation.breachHours.length, b.result.simulation.breachHours.length],
        ]
      : [];

  const box = { padding: 6, margin: "6px 12px 6px 0", width: 260 };

  return (
    <main style={{ padding: 24, maxWidth: 900 }}>
      <h1>Compare scenarios</h1>
      <Link href="/">Back to the advisor</Link>
      <div style={{ marginTop: 12 }}>
        <select style={box} value={idA} onChange={(e) => setIdA(e.target.value)}>
          <option value="">Scenario A</option>
          {list.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
          ))}
        </select>
        <select style={box} value={idB} onChange={(e) => setIdB(e.target.value)}>
          <option value="">Scenario B</option>
          {list.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.id})</option>
          ))}
        </select>
        <button onClick={compare} style={{ padding: "6px 14px" }}>Compare</button>
      </div>

      {error && <p style={{ color: "red" }}>Error: {error}</p>}

      {a && b && (
        <table border="1" cellPadding="8" style={{ borderCollapse: "collapse", marginTop: 16 }}>
          <thead>
            <tr>
              <th></th>
              <th>{a.name}</th>
              <th>{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, va, vb]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{va}</td>
                <td>{vb}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}