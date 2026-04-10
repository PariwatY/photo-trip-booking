import { deleteSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";

export async function GET(_req: NextRequest) {
  await deleteSession();
  redirect("/login");
}
