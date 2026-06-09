import { NextRequest } from "next/server";

// Simple in-memory credit tracking (use Supabase for production)
// This returns mock credit data for the UI
export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id") ?? "anonymous";
  
  // In a real app, query Supabase here
  return Response.json({
    userId,
    credits: 1500,
    used: 0,
    plan: "free",
    dailyLimit: 1500,
    resetsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });
}

export async function POST(req: NextRequest) {
  const { amount = 1 } = await req.json();
  // In a real app, deduct from Supabase here
  return Response.json({ success: true, deducted: amount });
}
