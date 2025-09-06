import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useSiteConfig } from "@/state/site-config";
import { bgStyleFrom } from "@/lib/background";

interface BoxProps {
  id: string;
  trigger?: "click" | "double";
  showEditButton?: boolean;
}

function computeShadow(intensity: number, direction: string) {
  const d = 6 + intensity;
  const blur = 12 + intensity * 1.5;
  const spread = Math.max(0, Math.floor(intensity / 6));
  const map: Record<string, [number, number]> = {
    "top-left": [-d, -d],
    "top-right": [d, -d],
    "bottom-left": [-d, d],
    "bottom-right": [d, d],
  };
  const [x, y] = map[direction] || [d, d];
  return `${x}px ${y}px ${blur}px ${spread}px rgba(0,0,0,0.15)`;
}

export function BoxCard({
  id,
  trigger = "click",
  showEditButton = false,
}: BoxProps) {
  const { state } = useSiteConfig();
  const box = state.boxes.find((b) => b.id === id);
  const modalEnabled = box?.modalEnabled !== false;
  const modalStyle = box?.modalStyle || {};
  const heightPx = box?.height || state.settings?.boxHeights?.small || 200;
  const [open, setOpen] = useState(false);

  // Track pointer movement to avoid opening dialog when the user is dragging
  const pointerState = React.useRef({ downX: 0, downY: 0, moved: false });

  if (!box) return null;

  const openIfAllowed = (e: React.MouseEvent) => {
    if (!modalEnabled) return;
    // ignore if pointer moved (drag)
    if (pointerState.current.moved) return;
    if (trigger === "click") setOpen(true);
  };

  const onDouble = (e: React.MouseEvent) => {
    if (!modalEnabled) return;
    if (pointerState.current.moved) return;
    if (trigger === "double") setOpen(true);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div
        role="button"
        aria-haspopup="dialog"
        tabIndex={modalEnabled ? 0 : -1}
        onClick={openIfAllowed}
        onDoubleClick={onDouble}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (!modalEnabled) return;
          if (e.key === "Enter" || e.key === " ") setOpen(true);
        }}
        onPointerDown={(e: React.PointerEvent) => {
          pointerState.current.downX = e.clientX;
          pointerState.current.downY = e.clientY;
          pointerState.current.moved = false;
        }}
        onPointerMove={(e: React.PointerEvent) => {
          const dx = Math.abs(e.clientX - pointerState.current.downX);
          const dy = Math.abs(e.clientY - pointerState.current.downY);
          if (dx > 4 || dy > 4) pointerState.current.moved = true;
        }}
        onPointerUp={() => {
          // reset shortly after pointer up
          setTimeout(() => (pointerState.current.moved = false), 50);
        }}
        className={cn(
          "group relative w-full border bg-white transition focus:outline-none focus:ring-2 focus:ring-brand-600 disabled:cursor-not-allowed",
          "overflow-hidden",
        )}
        style={{
          ...bgStyleFrom(box.background as any),
          borderRadius: (box.borderRadius ?? 12) + "px",
          boxShadow: box.shadow
            ? computeShadow(box.shadow.intensity, box.shadow.direction)
            : undefined,
        }}
        aria-disabled={!modalEnabled}
      >
        {/* Image on top with controlled height */}
        {box.imageUrl && (
          <div className="w-full">
            <img
              src={box.imageUrl}
              alt={box.title}
              className="w-full object-cover"
              style={{
                height: heightPx,
                borderTopLeftRadius: (box.borderRadius ?? 12) + "px",
                borderTopRightRadius: (box.borderRadius ?? 12) + "px",
              }}
            />
          </div>
        )}
        {/* Card body */}
        <div
          className="p-4 bg-white/90 backdrop-blur-[1px]"
          style={{ color: (box as any).textColor || undefined }}
        >
          <div
            className="text-base font-semibold text-neutral-900"
            style={{ color: (box as any).textColor || undefined }}
          >
            {box.title}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {(box.ctaMode === "button" ||
              box.ctaMode === "both" ||
              !box.ctaMode) && (
              <span className="inline-flex items-center px-3 py-2 text-sm rounded-md bg-brand-600 text-white shadow group-hover:bg-brand-500 transition-colors">
                {box.buttonLabel || "Read More"}
              </span>
            )}
            {(box.ctaMode === "icon" || box.ctaMode === "both") && (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5 text-brand-600"
              >
                <path d="M13.5 4.5a.75.75 0 0 1 .75-.75h5.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V6.31l-7.72 7.72a.75.75 0 1 1-1.06-1.06l7.72-7.72h-3.44a.75.75 0 0 1-.75-.75Z" />
                <path d="M3 6.75A2.25 2.25 0 0 1 5.25 4.5h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 0-.75.75v12.5c0 .414.336.75.75.75h12.5a.75.75 0 0 0 .75-.75v-5.5a.75.75 0 0 1 1.5 0v5.5A2.25 2.25 0 0 1 17.75 21H5.25A2.25 2.25 0 0 1 3 18.75V6.75Z" />
              </svg>
            )}
          </div>

          {showEditButton && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setOpen(true);
              }}
              className="absolute top-2 right-2 bg-white/90 p-1 rounded text-sm border"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      <DialogContent
        aria-describedby={`dialog-desc-${id}`}
        className="md:max-w-2xl lg:max-w-3xl max-h-[80vh] overflow-y-auto"
        style={{
          background: modalStyle.bg || undefined,
          color: modalStyle.text || undefined,
          boxShadow: modalStyle.shadow || undefined,
          borderRadius: modalStyle.radius
            ? `${modalStyle.radius}px`
            : undefined,
        }}
      >
        {/* Hidden description for accessibility to satisfy Radix warning */}
        <div id={`dialog-desc-${id}`} className="sr-only">
          {box.description
            ? typeof box.description === "string"
              ? box.description.replace(/<[^>]+>/g, "").slice(0, 200)
              : box.title
            : box.title}
        </div>
        <DialogHeader className="pb-4">
          <DialogTitle className="text-xl font-semibold leading-tight break-words">
            {box.title ?? "No Title"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 overflow-hidden">
          {box.imageUrl && (
            <div className="flex-shrink-0">
              <img
                src={box.imageUrl}
                alt={box.title}
                className="w-full h-64 object-cover rounded"
                style={{ maxWidth: "100%" }}
              />
            </div>
          )}
          {box?.description && (
            <div
              className="text-sm leading-6 break-words overflow-wrap-anywhere hyphens-auto prose prose-sm max-w-none"
              style={{
                wordWrap: "break-word",
                overflowWrap: "anywhere",
                whiteSpace: "pre-wrap",
                maxWidth: "100%",
              }}
              dangerouslySetInnerHTML={{ __html: box.description }}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Boxes() {
  const { state } = useSiteConfig();
  const visible = state.boxes.filter((b) => !b.hidden);
  const pad = state.settings?.sectionPadding?.boxes ?? 24;

  return (
    <section
      className="mx-auto max-w-[1200px] px-4 sm:px-6 mt-8 sm:mt-10"
      style={{
        paddingTop: pad,
        paddingBottom: pad,
        background: state.theme.boxesSectionBg,
      }}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {visible.map((b) => (
          <div
            key={b.id}
            className={cn(
              b.size === "large"
                ? "sm:col-span-2 lg:col-span-4"
                : b.size === "medium"
                  ? "sm:col-span-1 lg:col-span-2"
                  : "sm:col-span-1 lg:col-span-1",
            )}
          >
            <BoxCard id={b.id} />
          </div>
        ))}
      </div>
    </section>
  );
}
