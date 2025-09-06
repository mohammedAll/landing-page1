import type { SiteConfig, Box } from "@/state/site-config";

const KEY = "site-config-v1";

function readConfig(): SiteConfig | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SiteConfig;
  } catch {
    return null;
  }
}

function saveConfig(cfg: SiteConfig) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cfg));
  } catch (err) {
    console.warn("Failed to save site config to localStorage", err);
  }
  try {
    window.dispatchEvent(new CustomEvent("site-config-change", { detail: cfg }));
  } catch {}
}

export function getBoxes(): Box[] {
  const cfg = readConfig();
  return (cfg && Array.isArray(cfg.boxes) ? cfg.boxes : []) as Box[];
}

export function setBoxes(boxes: Box[]) {
  const cfg = readConfig() || ({} as SiteConfig);
  const next: SiteConfig = { ...cfg, boxes } as SiteConfig;
  saveConfig(next);
}

export function addBox(box: Box) {
  const cfg = readConfig() || ({} as SiteConfig);
  const arr = Array.isArray(cfg.boxes) ? cfg.boxes.slice() : [];
  arr.push(box);
  const next: SiteConfig = { ...cfg, boxes: arr } as SiteConfig;
  saveConfig(next);
}

export function updateBox(id: string, patch: Partial<Box>) {
  const cfg = readConfig() || ({} as SiteConfig);
  const arr = Array.isArray(cfg.boxes) ? cfg.boxes.slice() : [];
  const idx = arr.findIndex((b) => b.id === id);
  if (idx === -1) return;
  arr[idx] = { ...arr[idx], ...patch } as Box;
  const next: SiteConfig = { ...cfg, boxes: arr } as SiteConfig;
  saveConfig(next);
}

export function deleteBox(id: string) {
  const cfg = readConfig() || ({} as SiteConfig);
  const arr = Array.isArray(cfg.boxes) ? cfg.boxes.filter((b) => b.id !== id) : [];
  const next: SiteConfig = { ...cfg, boxes: arr } as SiteConfig;
  saveConfig(next);
}

// Expose future API toggle placeholder
export const useRemote = false;
export async function fetchBoxesFromApi() {
  // placeholder for switching to real API later
  const res = await fetch("/admin/boxes");
  if (!res.ok) throw new Error("Failed to fetch");
  const data = await res.json();
  return data;
}
