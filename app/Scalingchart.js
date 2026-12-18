export default function ScalingChart({ simulation }) {
  const { needed, active, fixedInstances, breachHours } = simulation;
  const W = 760;
  const H = 280;
  const left = 40;
  const top = 10;
  const bottom = 40;
  const plotH = H - top - bottom;
  const maxY = fixedInstances + 1;
  const slot = (W - left - 10) / 24;
  const y = (v) => top + plotH - (v / maxY) * plotH;
  const base = top + plotH;

  return (
    <svg viewBox={"0 0 " + W + " " + H} width="100%" style={{ maxWidth: W, background: "#111" }}>
      <line x1={left} x2={W - 10} y1={base} y2={base} stroke="#555" />
      <line
        x1={left} x2={W - 10}
        y1={y(fixedInstances)} y2={y(fixedInstances)}
        stroke="#ef4444" strokeDasharray="6 4"
      />
      <text x={left + 4} y={y(fixedInstances) - 4} fill="#ef4444" fontSize="11">
        Fixed for peak: {fixedInstances}
      </text>
      {needed.map((n, h) => {
        const x = left + h * slot;
        const w = slot / 2 - 2;
        return (
          <g key={h}>
            <rect x={x + 2} y={y(n)} width={w} height={base - y(n)} fill="#60a5fa" />
            <rect
              x={x + slot / 2} y={y(active[h])} width={w} height={base - y(active[h])}
              fill={breachHours.includes(h) ? "#f59e0b" : "#34d399"}
            />
            <text x={x + slot / 2} y={H - 22} fill="#aaa" fontSize="10" textAnchor="middle">
              {h}
            </text>
          </g>
        );
      })}
      <text x={W / 2} y={H - 6} fill="#aaa" fontSize="11" textAnchor="middle">
        Hour of day
      </text>
    </svg>
  );
}