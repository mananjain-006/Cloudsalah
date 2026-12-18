import { estimate } from "@/lib/calc";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be valid JSON" }, { status: 400 });
  }
  const result = estimate(body);
  return Response.json(result, { status: result.error ? 400 : 200 });
}