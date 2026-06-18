// app/api/test/route.ts
// Visit PUT/DELETE/PATCH on this route to test if IIS is blocking the verbs
// or if it's a DB/code issue

export async function GET() {
  return Response.json({ method: "GET", status: "ok" });
}

export async function POST(req: Request) {
  const body = await req.text();
  return Response.json({ method: "POST", status: "ok", body });
}

export async function PUT(req: Request) {
  const body = await req.text();
  return Response.json({ method: "PUT", status: "ok", body });
}

export async function PATCH(req: Request) {
  const body = await req.text();
  return Response.json({ method: "PATCH", status: "ok", body });
}

export async function DELETE(req: Request) {
  const body = await req.text();
  return Response.json({ method: "DELETE", status: "ok", body });
}