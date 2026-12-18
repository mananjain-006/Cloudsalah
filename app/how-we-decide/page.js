import Link from "next/link";
import { RULES } from "@/lib/recommend";

export default function HowWeDecide() {
  return (
    <main style={{ padding: 24, maxWidth: 800 }}>
      <h1>How we decide</h1>
      <p>CloudSalah applies these rules in order.</p>
      <ol>
        {RULES.map((rule) => (
          <li key={rule} style={{ margin: "8px 0" }}>{rule}</li>
        ))}
      </ol>
      <Link href="/">Back to the advisor</Link>
    </main>
  );
}