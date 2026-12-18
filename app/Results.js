import ScalingChart from "./Scalingchart";

const rupees = (n) => "₹" + n.toLocaleString("en-IN");

export default function Results({ result }) {
  const sim = result.simulation;
  const rec = result.recommendation;
  return (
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

      <h2>Recommendation</h2>
      <p>Service model: <b>{rec.serviceModel}</b></p>
      <p>Deployment model: <b>{rec.deploymentModel}</b></p>
      <ul>
        {rec.reasons.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <h2>Elasticity simulator ({sim.size} VM)</h2>
      <ScalingChart simulation={sim} />
      <p>Over-provisioning waste with fixed capacity: <b>{sim.wastePercent}%</b></p>
      <p>Fixed cost: {rupees(sim.fixedCost)} | With scaling: {rupees(sim.scaledCost)}</p>
      <p>Money saved by scaling: <b>{rupees(sim.saved)}</b></p>
      <p>
        SLA breach hours:{" "}
        <b>
          {sim.breachHours.length === 0
            ? "None"
            : sim.breachHours.map((h) => String(h).padStart(2, "0") + ":00").join(", ")}
        </b>
      </p>
    </>
  );
}