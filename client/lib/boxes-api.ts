import type { SiteConfig, Box } from "@/state/site-config";

const KEY = "site-config-v1";
const KEY_BOXES = "boxes";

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
    window.dispatchEvent(
      new CustomEvent("site-config-change", { detail: cfg }),
    );
  } catch {}
}

function readBoxesOnly(): Box[] {
  try {
    const raw = localStorage.getItem(KEY_BOXES);
    if (!raw) return [];
    return JSON.parse(raw) as Box[];
  } catch {
    return [];
  }
}

function saveBoxesOnly(boxes: Box[]) {
  try {
    localStorage.setItem(KEY_BOXES, JSON.stringify(boxes));
  } catch (err) {
    console.warn("Failed to save boxes to localStorage", err);
  }
  // Also update site-config-v1 to keep app in sync
  try {
    const cfg = readConfig() || ({} as SiteConfig);
    const next: SiteConfig = { ...cfg, boxes } as SiteConfig;
    saveConfig(next);
  } catch (err) {
    // ignore
  }
}

export function getBoxes(): Box[] {
  const boxes = readBoxesOnly();
  if (boxes && boxes.length) return boxes;
  const cfg = readConfig();
  return (cfg && Array.isArray(cfg.boxes) ? cfg.boxes : []) as Box[];
}

export function setBoxes(boxes: Box[]) {
  saveBoxesOnly(boxes);
}

export function addBox(box: Box) {
  const arr = readBoxesOnly();
  arr.push(box);
  saveBoxesOnly(arr);
}

export function updateBox(id: string, patch: Partial<Box>) {
  const arr = readBoxesOnly();
  const idx = arr.findIndex((b) => b.id === id);
  if (idx === -1) {
    // fallback to updating in site-config if boxes-only not present
    const cfg = readConfig();
    if (cfg && Array.isArray(cfg.boxes)) {
      const idx2 = cfg.boxes.findIndex((b) => b.id === id);
      if (idx2 !== -1) {
        cfg.boxes[idx2] = { ...cfg.boxes[idx2], ...patch } as Box;
        saveConfig(cfg);
      }
    }
    return;
  }
  arr[idx] = { ...arr[idx], ...patch } as Box;
  saveBoxesOnly(arr);
}

export function deleteBox(id: string) {
  const arr = readBoxesOnly();
  const next = arr.filter((b) => b.id !== id);
  saveBoxesOnly(next);
}

// Expose future API toggle placeholder
export const useRemote = false;
export async function fetchBoxesFromApi() {
  // If remote API not enabled, return localStorage-backed boxes
  if (!useRemote) {
    return getBoxes();
  }
  // placeholder for switching to real API later
  const res = await fetch("/admin/boxes");
  if (!res.ok) throw new Error("Failed to fetch");
  const data = await res.json();
  return data;
}
