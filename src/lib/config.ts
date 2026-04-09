import { readFile, writeFile } from "fs/promises";
import path from "path";

export interface ModelConfig {
  maxPhotographers: number;
  currentBookings: number;
}

export type ConfigMap = Record<string, ModelConfig>;

const CONFIG_PATH = path.join(process.cwd(), "src/lib/model-config.json");

export async function getConfig(): Promise<ConfigMap> {
  try {
    const data = await readFile(CONFIG_PATH, "utf-8");
    return JSON.parse(data) as ConfigMap;
  } catch {
    return {};
  }
}

export async function saveConfig(config: ConfigMap): Promise<void> {
  await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2));
}
