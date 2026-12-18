import { getSql } from "@/lib/db";

export async function GET(_request, { params }) {
  const { id } = await params;
  try {
    const sql = getSql();
    const rows = await sql`SELECT id, name, input, result, created_at
      FROM scenarios WHERE id = ${id}`;
    if (rows.length === 0) {
      return Response.json({ error: "Scenario not found" }, { status: 404 });
    }
    return Response.json(rows[0]);
  } catch {
    return Response.json({ error: "Database error" }, { status: 500 });
  }
}