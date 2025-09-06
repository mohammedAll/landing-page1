import { useSiteConfig } from "@/state/site-config";
import * as boxesApi from "@/lib/boxes-api";
import { useEffect, useMemo, useState } from "react";
import {
  GripVertical,
  Plus,
  Eye,
  EyeOff,
  Settings,
  Trash2,
} from "lucide-react";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Responsive, WidthProvider, type Layouts } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { BoxCard } from "@/components/home/Boxes";

import {
  AdminPageHeader,
  AdminCard,
  AdminSection,
  AdminButton,
  AdminIconButton,
  AdminInput,
  AdminSelect,
  AdminBadge,
  AdminEmptyState,
  AdminFormGroup,
} from "@/components/admin/AdminUI";
const ResponsiveGridLayout = WidthProvider(Responsive);

function expandShortHex(hex?: string): string | undefined {
  if (!hex) return hex;
  const m = hex.trim().match(/^#([0-9a-fA-F]{3})$/);
  if (m) {
    const [r, g, b] = m[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return hex;
}

export default function BoxesAdmin() {
  const { state, set } = useSiteConfig();
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [drafts, setDrafts] = useState(() =>
    state.boxes.map((b) => ({ ...b })),
  );

  useEffect(() => {
    setDrafts(state.boxes.map((b) => ({ ...b })));
  }, [state.boxes.length]);

  const setDraft = (id: string, patch: any) => {
    setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    // Persist live preview to localStorage via boxes API
    try {
      boxesApi.updateBox(id, patch);
    } catch (err) {
      console.warn("Failed to persist draft", err);
    }
  };

  const add = () => {
    const nb = {
      id: crypto.randomUUID(),
      title: "New Box",
      type: "image" as const,
      size: "small" as const,
      height: 200,
      background: { kind: "color", color: "#f3f4f6" } as any,
      buttonLabel: "Read More",
      ctaMode: "button" as const,
      modalEnabled: true,
      borderRadius: 12,
      shadow: { intensity: 12, direction: "bottom-right" as const },
      modalStyle: {
        bg: "#111111",
        text: "#ffffff",
        shadow: "0 10px 30px rgba(0,0,0,0.3)",
        radius: 16,
      },
    };

    // Ensure layouts have a default entry for the new box across breakpoints
    const existing = (state.settings as any)?.boxesLayouts || {};
    const bps = ["lg", "md", "sm", "xs", "xxs"];
    const merged: any = {};
    for (const bp of bps) {
      const arr = Array.isArray(existing[bp]) ? existing[bp].slice() : [];
      // only push if not present
      if (!arr.find((it: any) => String(it?.i) === String(nb.id))) {
        arr.push({ i: nb.id, x: 0, y: 0, w: 2, h: 2 });
      }
      merged[bp] = arr;
    }

    try {
      boxesApi.addBox(nb);
      // Also persist new layouts
      const cfg = JSON.parse(localStorage.getItem("site-config-v1") || "{}");
      cfg.settings = { ...(cfg.settings || {}), boxesLayouts: merged };
      localStorage.setItem("site-config-v1", JSON.stringify(cfg));
      window.dispatchEvent(
        new CustomEvent("site-config-change", { detail: cfg }),
      );
    } catch (err) {
      console.warn("Failed to add box", err);
    }
  };

  const remove = (id: string) => {
    try {
      boxesApi.deleteBox(id);
    } catch (err) {
      console.warn("Failed to delete box", err);
    }
  };
  const toggle = (id: string) => {
    try {
      const b = state.boxes.find((bb) => bb.id === id);
      boxesApi.updateBox(id, { hidden: !b?.hidden });
    } catch (err) {
      console.warn("Failed to toggle box", err);
    }
  };

  const apply = (id: string) => {
    const draft = drafts.find((d) => d.id === id);
    if (!draft) return;
    try {
      boxesApi.updateBox(id, draft as any);
    } catch (err) {
      console.warn("Failed to apply draft", err);
    }
  };

  const onDragStart = (i: number) => setDragIdx(i);
  const onDrop = (i: number) => {
    if (dragIdx === null) return;
    const arr = [...state.boxes];
    const [it] = arr.splice(dragIdx, 1);
    arr.splice(i, 0, it);
    set({ boxes: arr });
    setDragIdx(null);
  };

  const items = useMemo(
    () =>
      state.boxes.map((b) => ({
        live: b,
        draft: drafts.find((d) => d.id === b.id) || b,
      })),
    [state.boxes, drafts],
  );

  const rowHeight = 40;
  const breakpoints = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 } as const;
  const cols = { lg: 12, md: 10, sm: 8, xs: 4, xxs: 1 } as const;

  function sizeToW(size?: string, bp: keyof typeof cols = "lg"): number {
    const total = cols[bp];
    if (size === "large") return total;
    if (size === "medium") return Math.max(2, Math.round(total / 2));
    return Math.max(1, Math.round(total / 4));
  }

  function heightToH(h?: number): number {
    const px = typeof h === "number" ? h : 200;
    return Math.max(2, Math.round(px / rowHeight));
  }

  function normalizeLayouts(raw: any): Layouts {
    const out: Partial<Layouts> = {};
    const keys = Object.keys(cols) as Array<keyof typeof cols>;
    const existing = raw || {};

    for (const bp of keys) {
      const arr = Array.isArray(existing[bp]) ? existing[bp] : [];
      const mapById: Record<string, any> = {};
      for (const entry of arr) {
        if (!entry || typeof entry !== "object") continue;
        mapById[String(entry.i)] = entry;
      }

      const items = state.boxes.map((b, i) => {
        const e = mapById[b.id];
        const defaultX = (i * sizeToW(b.size, bp)) % cols[bp];
        const defaultW = sizeToW(b.size, bp);
        const defaultH = heightToH(b.height);
        const x = Number(e?.x);
        const y = Number(e?.y);
        const w = Number(e?.w);
        const h = Number(e?.h);
        return {
          i: b.id,
          x: Number.isFinite(x) ? x : defaultX,
          y: Number.isFinite(y) ? y : Infinity,
          w: Number.isFinite(w)
            ? Math.max(1, Math.min(cols[bp], w))
            : Math.max(1, Math.min(cols[bp], defaultW)),
          h: Number.isFinite(h) ? Math.max(1, h) : Math.max(1, defaultH),
        };
      });

      out[bp] = items as any;
    }

    return out as Layouts;
  }

  function ensureLayoutsFromBoxes(): Layouts {
    const existing = (state.settings as any)?.boxesLayouts as
      | Layouts
      | undefined;
    const normalized = normalizeLayouts(existing);
    return normalized;
  }

  const layouts = useMemo(
    () => ensureLayoutsFromBoxes(),
    [state.boxes.length, JSON.stringify(state.settings?.boxesLayouts || {})],
  );

  // Create a fully numeric safe copy of layouts to pass to RGL and for child data-grid
  const safeLayouts = useMemo(() => {
    const safe: any = {};
    for (const k of Object.keys(layouts || {})) {
      safe[k] =
        (layouts as any)[k]?.map((it: any, idx: number) => ({
          i: String(it?.i ?? idx),
          x: Number.isFinite(Number(it?.x)) ? Number(it.x) : 0,
          y: Number.isFinite(Number(it?.y)) ? Number(it.y) : 0,
          w: Number.isFinite(Number(it?.w)) ? Math.max(1, Number(it.w)) : 1,
          h: Number.isFinite(Number(it?.h)) ? Math.max(1, Number(it.h)) : 1,
        })) || [];
    }
    return safe as Layouts;
  }, [layouts]);

  const [currentBp, setCurrentBp] = useState<keyof typeof cols>("lg");

  const persistLayoutsForBreakpoint = (
    bp: keyof typeof cols,
    layoutArr: any[],
  ) => {
    const existing = (state.settings as any)?.boxesLayouts || {};
    const merged = { ...(existing || {}) } as any;
    merged[bp] = layoutArr;
    onLayoutsChange(merged as Layouts);
  };

  const onLayoutsChange = (ls: Layouts) => {
    // sanitize numeric values before saving
    const sanitized: any = {};
    for (const k in ls) {
      sanitized[k] = (ls as any)[k]?.map((it: any) => ({
        i: String(it.i),
        x: Number.isFinite(Number(it.x)) ? Number(it.x) : 0,
        y: Number.isFinite(Number(it.y)) ? Number(it.y) : 0,
        w: Math.max(1, Number(it.w) || 1),
        h: Math.max(1, Number(it.h) || 1),
      }));
    }

    // Avoid causing re-render loops: only update site config if layouts changed
    try {
      const current = (state.settings as any)?.boxesLayouts || {};
      const curStr = JSON.stringify(current);
      const nextStr = JSON.stringify(sanitized);
      if (curStr !== nextStr) {
        set({
          settings: {
            ...(state.settings || {}),
            boxesLayouts: sanitized,
          } as any,
        });
      }
    } catch (err) {
      // Fallback to blind set if stringify fails for some reason
      set({
        settings: { ...(state.settings || {}), boxesLayouts: sanitized } as any,
      });
    }
  };

  // ResponsiveGridLayout sometimes emits onLayoutChange (singular) per breakpoint.
  // Accept both full layouts object and single-layout callbacks and normalize.
  const handleLayoutChange = (layout: any, allLayouts?: Layouts) => {
    if (allLayouts && typeof allLayouts === "object") {
      onLayoutsChange(allLayouts);
    } else if (Array.isArray(layout)) {
      // fallback: assume lg breakpoint
      onLayoutsChange({ lg: layout });
    }
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Content Boxes"
        description="Create and manage feature boxes, cards, and content sections for your website."
        action={
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-600">
              {state.boxes.filter((b) => !b.hidden).length} visible /{" "}
              {state.boxes.length} total
            </div>
            <AdminButton onClick={add}>
              <Plus className="h-4 w-4 mr-2" />
              Add Box
            </AdminButton>
          </div>
        }
      />

      <AdminCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold">Live Preview</div>
            <div className="text-sm text-gray-600">
              Drag to move, resize from edges/corners. Responsive by breakpoint.
            </div>
          </div>
        </div>
        <div>
          {/* Ensure we pass fully numeric layouts to react-grid-layout */}
          <ResponsiveGridLayout
            className="layout"
            layouts={layouts}
            breakpoints={breakpoints as any}
            cols={cols as any}
            rowHeight={rowHeight}
            margin={[16, 16] as any}
            containerPadding={[0, 0] as any}
            compactType="vertical"
            isResizable
            isDraggable
            isBounded={true}
            resizeHandles={["s", "w", "e", "n", "sw", "se", "nw", "ne"]}
            onLayoutChange={handleLayoutChange}
            onBreakpointChange={(bp) => setCurrentBp(bp as any)}
            onDragStop={(layout) =>
              persistLayoutsForBreakpoint(currentBp, layout)
            }
            onResizeStop={(layout) =>
              persistLayoutsForBreakpoint(currentBp, layout)
            }
            preventCollision={true}
            allowOverlap={false}
          >
            {state.boxes
              .filter((b) => !b.hidden)
              .map((b, idx) => {
                const lg = ((layouts as any)?.lg || []).find(
                  (it: any) => String(it.i) === String(b.id),
                );
                const item = lg || { i: b.id, x: 0, y: idx, w: 1, h: 1 };
                return (
                  <div
                    key={b.id}
                    data-grid={{
                      i: String(item.i),
                      x: Number(item.x) || 0,
                      y: Number(item.y) || idx,
                      w: Number(item.w) || 1,
                      h: Number(item.h) || 1,
                    }}
                  >
                    <BoxCard
                      id={b.id}
                      trigger={"double"}
                      showEditButton={true}
                    />
                  </div>
                );
              })}
          </ResponsiveGridLayout>
        </div>
      </AdminCard>

      <div className="space-y-6">
        {items.map(({ live, draft }, i) => (
          <AdminCard
            key={live.id}
            className="relative"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(i)}
          >
            <div className="flex items-center gap-3">
              <span
                title="Drag to reorder"
                className="cursor-grab inline-flex items-center justify-center h-8 w-8 rounded bg-neutral-100"
                draggable
                onDragStart={() => onDragStart(i)}
              >
                <GripVertical className="h-4 w-4 text-neutral-600" />
              </span>
              <input
                value={draft.title}
                onChange={(e) => setDraft(live.id, { title: e.target.value })}
                className="border rounded px-2 py-1 text-sm flex-1"
              />
              <select
                value={draft.size as any}
                onChange={(e) =>
                  setDraft(live.id, { size: e.target.value as any })
                }
                className="border rounded px-2 py-1 text-sm"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
              <input
                type="number"
                min={120}
                max={600}
                value={draft.height || 200}
                onChange={(e) =>
                  setDraft(live.id, { height: Number(e.target.value) })
                }
                className="w-24 border rounded px-2 py-1 text-sm"
              />
              <AdminIconButton
                variant="secondary"
                size="small"
                onClick={() => toggle(live.id)}
                title={live.hidden ? "Show box" : "Hide box"}
              >
                {live.hidden ? (
                  <Eye className="h-3 w-3" />
                ) : (
                  <EyeOff className="h-3 w-3" />
                )}
              </AdminIconButton>
              <AdminIconButton
                variant="danger"
                size="small"
                onClick={() => remove(live.id)}
                title="Delete box"
              >
                <Trash2 className="h-3 w-3" />
              </AdminIconButton>
            </div>

            <div className="mt-3 grid lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {draft.imageUrl && (
                    <img
                      src={draft.imageUrl}
                      alt="preview"
                      className="h-14 w-24 object-cover rounded"
                    />
                  )}
                  <label className="text-xs px-2 py-1 rounded bg-neutral-800 text-white cursor-pointer">
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await new Promise<string>((res, rej) => {
                          const r = new FileReader();
                          r.onload = () => res(r.result as string);
                          r.onerror = rej;
                          r.readAsDataURL(f);
                        });
                        setDraft(live.id, { imageUrl: url, type: "image" });
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="text-sm">CTA Mode</label>
                  <select
                    value={draft.ctaMode || "button"}
                    onChange={(e) =>
                      setDraft(live.id, { ctaMode: e.target.value as any })
                    }
                    className="border rounded px-2 py-1 text-sm"
                  >
                    <option value="button">Button only</option>
                    <option value="icon">Icon only</option>
                    <option value="both">Button + Icon</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm">Button Label</label>
                  <input
                    value={draft.buttonLabel || "Read More"}
                    onChange={(e) =>
                      setDraft(live.id, { buttonLabel: e.target.value })
                    }
                    className="w-full border rounded px-2 py-1 text-sm"
                  />
                  <label className="text-sm flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.modalEnabled !== false}
                      onChange={(e) =>
                        setDraft(live.id, { modalEnabled: e.target.checked })
                      }
                    />{" "}
                    Enable Modal
                  </label>
                </div>

                <div className="space-y-2">
                  <label className="text-sm">Border Radius</label>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    value={draft.borderRadius ?? 12}
                    onChange={(e) =>
                      setDraft(live.id, {
                        borderRadius: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm">Shadow</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={draft.shadow?.direction || "bottom-right"}
                      onChange={(e) =>
                        setDraft(live.id, {
                          shadow: {
                            ...(draft.shadow || { intensity: 12 }),
                            direction: e.target.value as any,
                          },
                        })
                      }
                      className="border rounded px-2 py-1 text-sm"
                    >
                      <option value="top-left">Top Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="bottom-right">Bottom Right</option>
                    </select>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      value={draft.shadow?.intensity ?? 12}
                      onChange={(e) =>
                        setDraft(live.id, {
                          shadow: {
                            ...(draft.shadow || { direction: "bottom-right" }),
                            intensity: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm">Background</label>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={draft.background?.kind || "color"}
                      onChange={(e) =>
                        setDraft(live.id, {
                          background:
                            e.target.value === "color"
                              ? { kind: "color", color: "#f3f4f6" }
                              : e.target.value === "gradient"
                                ? {
                                    kind: "gradient",
                                    from: "#ffffff",
                                    to: "#f3f4f6",
                                    direction: "to bottom",
                                  }
                                : ({
                                    kind: "image",
                                    url:
                                      (draft.background &&
                                        (draft.background as any).url) ||
                                      "",
                                    scale: 100,
                                    opacity: 1,
                                    overlay: "none",
                                    overlayStrength: 0.4,
                                  } as any),
                        })
                      }
                      className="border rounded px-2 py-1 text-sm"
                    >
                      <option value="color">Color</option>
                      <option value="gradient">Gradient</option>
                      <option value="image">Image</option>
                    </select>
                    {draft.background?.kind === "color" && (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="color"
                          value={(draft.background as any).color || "#f3f4f6"}
                          onChange={(e) =>
                            setDraft(live.id, {
                              background: {
                                kind: "color",
                                color:
                                  expandShortHex(e.target.value) ||
                                  e.target.value,
                              } as any,
                            })
                          }
                          className="w-10 h-10 p-0 border rounded"
                        />
                        <input
                          type="text"
                          value={(draft.background as any).color || "#f3f4f6"}
                          onChange={(e) =>
                            setDraft(live.id, {
                              background: {
                                kind: "color",
                                color:
                                  expandShortHex(e.target.value) ||
                                  e.target.value,
                              } as any,
                            })
                          }
                          className="border rounded px-2 py-1 text-sm w-28"
                        />
                      </div>
                    )}
                    {draft.background?.kind === "gradient" && (
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={(draft.background as any).from || "#ffffff"}
                          onChange={(e) =>
                            setDraft(live.id, {
                              background: {
                                ...(draft.background as any),
                                from:
                                  expandShortHex(e.target.value) ||
                                  e.target.value,
                              } as any,
                            })
                          }
                        />
                        <input
                          type="color"
                          value={(draft.background as any).to || "#f3f4f6"}
                          onChange={(e) =>
                            setDraft(live.id, {
                              background: {
                                ...(draft.background as any),
                                to:
                                  expandShortHex(e.target.value) ||
                                  e.target.value,
                              } as any,
                            })
                          }
                        />
                        <select
                          value={
                            (draft.background as any).direction || "to bottom"
                          }
                          onChange={(e) =>
                            setDraft(live.id, {
                              background: {
                                ...(draft.background as any),
                                direction: e.target.value,
                              } as any,
                            })
                          }
                          className="border rounded px-2 py-1 text-sm"
                        >
                          <option value="to top">to top</option>
                          <option value="to bottom">to bottom</option>
                          <option value="to left">to left</option>
                          <option value="to right">to right</option>
                          <option value="to top right">to top right</option>
                          <option value="to top left">to top left</option>
                          <option value="to bottom right">
                            to bottom right
                          </option>
                          <option value="to bottom left">to bottom left</option>
                        </select>
                      </div>
                    )}
                    {draft.background?.kind === "image" && (
                      <div className="space-y-2 w-full">
                        {(draft.background as any).url && (
                          <img
                            src={(draft.background as any).url}
                            alt="bg"
                            className="h-14 w-24 object-cover rounded"
                          />
                        )}
                        <label className="text-xs px-2 py-1 rounded bg-neutral-800 text-white cursor-pointer inline-block">
                          Upload Background
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await new Promise<string>(
                                (res, rej) => {
                                  const r = new FileReader();
                                  r.onload = () => res(r.result as string);
                                  r.onerror = rej;
                                  r.readAsDataURL(f);
                                },
                              );
                              const bg = draft.background as any;
                              setDraft(live.id, {
                                background: {
                                  kind: "image",
                                  url,
                                  scale: bg?.scale || 100,
                                  opacity: bg?.opacity ?? 1,
                                  overlay: bg?.overlay || "none",
                                  overlayStrength: bg?.overlayStrength ?? 0.4,
                                } as any,
                              });
                            }}
                          />
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="text-xs w-16">Scale</span>
                          <input
                            type="range"
                            min={50}
                            max={200}
                            value={(draft.background as any).scale || 100}
                            onChange={(e) =>
                              setDraft(live.id, {
                                background: {
                                  ...(draft.background as any),
                                  scale: Number(e.target.value),
                                } as any,
                              })
                            }
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs w-16">Opacity</span>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={(draft.background as any).opacity ?? 1}
                            onChange={(e) =>
                              setDraft(live.id, {
                                background: {
                                  ...(draft.background as any),
                                  opacity: Number(e.target.value),
                                } as any,
                              })
                            }
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs w-16">Adjust</span>
                          <select
                            value={(draft.background as any).overlay || "none"}
                            onChange={(e) =>
                              setDraft(live.id, {
                                background: {
                                  ...(draft.background as any),
                                  overlay: e.target.value as any,
                                } as any,
                              })
                            }
                            className="border rounded px-2 py-1 text-sm"
                          >
                            <option value="none">None</option>
                            <option value="darken">Darken</option>
                            <option value="lighten">Lighten</option>
                          </select>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={
                              (draft.background as any).overlayStrength ?? 0.4
                            }
                            onChange={(e) =>
                              setDraft(live.id, {
                                background: {
                                  ...(draft.background as any),
                                  overlayStrength: Number(e.target.value),
                                } as any,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <label className="text-sm">Text Color</label>
                  <input
                    type="color"
                    value={draft.textColor || "#111111"}
                    onChange={(e) =>
                      setDraft(live.id, {
                        textColor:
                          expandShortHex(e.target.value) || e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm">Modal Styles</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs">BG</span>
                    <input
                      type="color"
                      value={expandShortHex(draft.modalStyle?.bg) || "#111111"}
                      onChange={(e) =>
                        setDraft(live.id, {
                          modalStyle: {
                            ...draft.modalStyle,
                            bg: expandShortHex(e.target.value),
                          },
                        })
                      }
                    />
                    <span className="text-xs">Text</span>
                    <input
                      type="color"
                      value={
                        expandShortHex(draft.modalStyle?.text) || "#ffffff"
                      }
                      onChange={(e) =>
                        setDraft(live.id, {
                          modalStyle: {
                            ...draft.modalStyle,
                            text: expandShortHex(e.target.value),
                          },
                        })
                      }
                    />
                    <span className="text-xs">Radius</span>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      value={draft.modalStyle?.radius || 16}
                      onChange={(e) =>
                        setDraft(live.id, {
                          modalStyle: {
                            ...draft.modalStyle,
                            radius: Number(e.target.value),
                          },
                        })
                      }
                    />
                  </div>
                  <input
                    value={
                      draft.modalStyle?.shadow || "0 10px 30px rgba(0,0,0,0.3)"
                    }
                    onChange={(e) =>
                      setDraft(live.id, {
                        modalStyle: {
                          ...draft.modalStyle,
                          shadow: e.target.value,
                        },
                      })
                    }
                    className="w-full border rounded px-2 py-1 text-xs"
                    placeholder="CSS box-shadow"
                  />
                </div>

                <label className="block text-sm">Description</label>
                <RichTextEditor
                  value={draft.description || ""}
                  onChange={(html) => setDraft(live.id, { description: html })}
                />

                <div className="flex items-center justify-end gap-2">
                  <AdminButton onClick={() => apply(live.id)} variant="primary">
                    Apply Changes
                  </AdminButton>
                </div>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>
      <div className="text-sm text-neutral-600 mt-3">
        Drag using the handle to reorder. Changes apply when you press Apply.
      </div>
    </div>
  );
}
