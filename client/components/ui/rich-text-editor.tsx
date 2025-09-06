import React, { useEffect, useMemo, useRef, useState } from "react";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

export function RichTextEditor({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (html: string) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    // Only update if external change differs from DOM (prevents caret jump)
    if (ref.current.innerHTML !== value) ref.current.innerHTML = value || "";
  }, [value]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!t) return;
      if (
        ref.current &&
        !ref.current.contains(t) &&
        !(t.closest && t.closest(".rte-toolbar"))
      )
        setShowEmoji(false);
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const exec = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    // Sync back
    if (ref.current) onChange(ref.current.innerHTML);
  };

  const insertEmoji = (native: string) => {
    // Insert at caret
    const sel = window.getSelection();
    if (sel && sel.getRangeAt && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(native));
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    if (ref.current) onChange(ref.current.innerHTML);
  };

  return (
    <div className={className}>
      <div className="rte-toolbar mb-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("bold")}
        >
          Bold
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("italic")}
        >
          Italic
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("underline")}
        >
          Underline
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("insertUnorderedList")}
        >
          Bullets
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("insertOrderedList")}
        >
          Numbers
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("formatBlock", "<h3>")}
        >
          H3
        </button>
        <button
          type="button"
          className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
          onClick={() => exec("formatBlock", "<h4>")}
        >
          H4
        </button>
        <div className="relative">
          <button
            type="button"
            className="px-2 py-1 text-xs rounded border bg-white hover:bg-gray-50"
            onClick={() => setShowEmoji((s) => !s)}
          >
            Emoji
          </button>
          {showEmoji && (
            <div className="absolute z-20 mt-2">
              <Picker
                data={data}
                onEmojiSelect={(e: any) => {
                  insertEmoji(e.native);
                }}
                theme="light"
              />
            </div>
          )}
        </div>
      </div>
      <div
        ref={ref}
        contentEditable
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[120px] rounded border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 bg-white"
        suppressContentEditableWarning
      />
    </div>
  );
}
