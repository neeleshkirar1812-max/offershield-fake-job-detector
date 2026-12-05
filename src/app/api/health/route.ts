import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", service: "offershield" });
  } catch (err) {
    console.error("Healthcheck DB error:", err);
    return NextResponse.json(
      { status: "error", service: "offershield" },
      { status: 500 }
    );
  }
}
