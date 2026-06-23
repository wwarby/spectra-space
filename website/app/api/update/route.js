import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  // Read includeBeta flag from headers
  const includeBeta = request.headers.get("x-include-beta") === "true";
  
  const manifestUrl = includeBeta
    ? "https://download.spectraspace.app/releases/latest-beta.json"
    : "https://download.spectraspace.app/releases/latest.json";

  try {
    const res = await fetch(manifestUrl, { cache: "no-store" });
    
    if (res.status === 404) {
      // 204 No Content is the standard Tauri response for "no updates"
      return new Response(null, { status: 204 });
    }

    if (!res.ok) {
      console.error(`Failed to fetch manifest from R2: ${res.statusText}`);
      return new Response(null, { status: 204 });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error checking for updates:", error);
    return new Response(null, { status: 204 });
  }
}
