import { NextResponse } from "next/server";
import { getPublicReportById } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const report = await getPublicReportById(id);

  if (!report) {
    return NextResponse.json(
      { ok: false, error: "Report not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    report,
  });
}
