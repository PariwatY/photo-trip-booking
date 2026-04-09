"use server";

import { revalidatePath } from "next/cache";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export async function updateMaxPhotographers(modelId: string, max: number) {
  await fetch(`${API_URL}/api/models/${modelId}/slots`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ maxPhotographers: Math.max(1, max) }),
    cache: "no-store",
  });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/photographers/${modelId}`);
}
