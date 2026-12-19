"use client";
import Link from "next/link";
import { useState } from "react";
import { TEMPLATES } from "@/lib/templates";
import ScalingChart from "./Scalingchart";
const rupees = (n) => "₹" + n.toLocaleString("en-IN");

export default function Home() {
  const [templateName, setTemplateName] = useState("College ERP");
  const [trafficText, setTrafficText] = useState(TEMPLATES["College ERP"].join(", "));
  const [users, setUsers] = useState(100);
  const [storageGb, setStorageGb] = useState(50);
  const [dataOutGb, setDataOutGb] = useState(100);
  const [osControl, setOsControl] = useState(false);
  const [dataOnCampus, setDataOnCampus] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
    const [scenarioName, setScenarioName] = useState("");
  const [savedId, setSavedId] = useState("");

  function pickTemplate(name) {
    setTemplateName(name);
    setTrafficText(TEMPLATES[name].join(", "));
  }
  function buildInput() {
    const traffic = trafficText
      .split(",")
      .map((v) => (v.trim() === "" ? NaN : Number(v.trim())));
    return {
      users: Number(users),
      traffic,
      storageGb: Number(storageGb),
      dataOutGb: Number(dataOutGb),
      osControl,
      dataOnCampus,
    };
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSavedId("");
    setResult(null);
    const res = await fetch("/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildInput()),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else setResult(data);
  }

  async function saveScenario() {
    setError("");
    const res = await fetch("/api/scenarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: scenarioName, input: buildInput() }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else setSavedId(data.id);
  }
  const box = { display: "block", margin: "6px 0", padding: 6, width: 320 };

  return (
    <main style={{ padding: 24, maxWidth: 900 }}>
      <h1> CloudSalah </h1>
      <p>Find the right cloud service model and compare monthly costs.</p>
       <div>
        <Link href="/how-we-decide">How we decide</Link> 
        </div>
        <div>
        <Link href="/compare">Compare saved scenarios</Link>
      </div>
      <form onSubmit={submit}>
        <label>Traffic template</label>
        <select style={box} value={templateName} onChange={(e) => pickTemplate(e.target.value)}>
          {Object.keys(TEMPLATES).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>

        <label>24 hourly traffic values (requests/second, comma separated)</label>
        <textarea
          style={{ ...box, width: "100%" }}
          rows={3}
          value={trafficText}
          onChange={(e) => setTrafficText(e.target.value)}
        />

        <label>Users</label>
        <input style={box} type="number" value={users} onChange={(e) => setUsers(e.target.value)} />
        <label>Storage (GB)</label>
        <input style={box} type="number" value={storageGb} onChange={(e) => setStorageGb(e.target.value)} />
        <label>Data transfer out (GB)</label>
        <input style={box} type="number" value={dataOutGb} onChange={(e) => setDataOutGb(e.target.value)} />

        <label>
          <input type="checkbox" checked={osControl} onChange={(e) => setOsControl(e.target.checked)} /> OS-level control needed
        </label>
        <br />
        <label>
          <input type="checkbox" checked={dataOnCampus} onChange={(e) => setDataOnCampus(e.target.checked)} /> Data must stay on campus
        </label>
        <br />
        <button type="submit" style={{ marginTop: 12, padding: "8px 16px" }}>
          Compare costs
        </button>
      </form>

      {error && <p style={{ color: "red" }}>Error: {error}</p>}
      {result && (
        <div style={{ margin: "12px 0" }}>
          <input
            style={box}
            placeholder="Scenario name"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
          />
          <button type="button" onClick={saveScenario} disabled={savedId !== ""} style={{ padding: "6px 14px" }}>
            Save scenario
          </button>
          {savedId && (
            <p>
              Saved! Share link: <Link href={"/scenario/" + savedId}>{"/scenario/" + savedId}</Link>
            </p>
          )}
        </div>
      )}
      {result && (
        <>
          <h2>Monthly cost (30 days)</h2>
          <p>Peak traffic: {result.peakRps} req/s</p>
          <table border="1" cellPadding="8" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th>Option</th><th>Detail</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th>
              </tr>
            </thead>
            <tbody>
              {result.options.map((o) => (
                <tr key={o.key} style={o.key === result.cheapest ? { background: "#1f5130" } : {}}>
                  <td>{o.label}{o.key === result.cheapest ? " (cheapest)" : ""}</td>
                  <td>{o.detail}</td>
                  <td>{rupees(o.compute)}</td>
                  <td>{rupees(o.storage)}</td>
                  <td>{rupees(o.transfer)}</td>
                  <td><b>{rupees(o.total)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          
        {result.recommendation && (
          <>
            <h2>Recommendation</h2>
            <p>Service model: <b>{result.recommendation.serviceModel}</b></p>
            <p>Deployment model: <b>{result.recommendation.deploymentModel}</b></p>
            <ul>
              {result.recommendation.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </>
        )}
                {result.simulation && (
          <>
            <h2>Elasticity simulator ({result.simulation.size} VM)</h2>
            <ScalingChart simulation={result.simulation} />
            <p>
              Blue: instances needed. Green: instances running after the {1}-hour scale-up delay.
              Orange: SLA breach hour. Red dashed: fixed provisioning for the peak.
            </p>
            <p>Over-provisioning waste with fixed capacity: <b>{result.simulation.wastePercent}%</b></p>
            <p>Fixed cost: {rupees(result.simulation.fixedCost)} | With scaling: {rupees(result.simulation.scaledCost)}</p>
            <p>Money saved by scaling: <b>{rupees(result.simulation.saved)}</b></p>
            <p>
              SLA breach hours:{" "}
              <b>
                {result.simulation.breachHours.length === 0
                  ? "None"
                  : result.simulation.breachHours.map((h) => String(h).padStart(2, "0") + ":00").join(", ")}
              </b>
            </p>
          </>
        )}
      </>
    )}
    </main>
  );
}
  