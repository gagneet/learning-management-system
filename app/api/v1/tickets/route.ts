import { NextRequest, NextResponse } from "next/server";
import { GET as listTickets } from "@/app/api/tickets/route";

// v1 is an alias of /api/tickets (validated enums, permissions, unique numbering).
export { POST } from "@/app/api/tickets/route";

// v1 contract: GET returns a bare array.
export async function GET(request: NextRequest) {
  const res = await listTickets(request);
  if (!res.ok) return res;
  const { tickets } = await res.json();
  return NextResponse.json(tickets);
}
