import { NextResponse } from "next/server";
import { AuthError } from "@/lib/drive";
import { loadCatalog } from "@/lib/driveCatalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await loadCatalog();
    return NextResponse.json(catalog);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("/api/songs error", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error desconocido" },
      { status: 500 },
    );
  }
}
