"use server";

import { revalidatePath } from "next/cache";
import { getApiToken } from "@/lib/session";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export async function updateMaxPhotographers(modelId: string, max: number) {
  const token = await getApiToken();
  await fetch(`${API_URL}/api/models/${modelId}/slots`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ maxPhotographers: Math.max(1, max) }),
  });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/photographers/${modelId}`);
}
