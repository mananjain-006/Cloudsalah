import { estimate } from "@/lib/calc";
import { getSql } from "@/lib/db";

export async function POST(request) {
  let body;
  try {
    body = (await request.json()) || {};
  } catch {
    return Response.json({ error: "Body must be valid JSON" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name === "" || name.length > 60) {
    return Response.json(
      { error: "Scenario name is required (up to 60 characters)" },
      { status: 400 }
    );
  }

  // Result server par dobara nikalte hain, client par bharosa nahi
  const result = estimate(body.input);
  if (result.error) {
    return Response.json(result, { status: 400 });
  }

  const id = crypto.randomUUID().slice(0, 8);
  try {
    const sql = getSql();
    await sql`INSERT INTO scenarios (id, name, input, result)
      VALUES (${id}, ${name}, ${JSON.stringify(body.input)}::jsonb, ${JSON.stringify(result)}::jsonb)`;
  } catch {
    return Response.json({ error: "Could not save the scenario" }, { status: 500 });
  }
  return Response.json({ id }, { status: 201 });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name, created_at FROM scenarios
      ORDER BY created_at DESC LIMIT ${limit}`;
    return Response.json({ scenarios: rows });
  } catch {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
}