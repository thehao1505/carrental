"use client";

import { useEffect, useRef } from "react";
import ImageExtension from "@tiptap/extension-image";
import { TextSelection } from "@tiptap/pm/state";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";

/**
 * Body images in the editor, each with its alt-text field right underneath.
 * The field is part of the editor's view only: the saved document is the same
 * image node, and the public article renders it as a plain <img alt>.
 */

/** src of an image just inserted from the toolbar: its alt field takes focus once. */
let focusNextSrc: string | null = null;
export const focusAltOfNewImage = (src: string) => {
  focusNextSrc = src;
};

function ImageView({ node, updateAttributes, selected, editor, getPos }: ReactNodeViewProps) {
  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusNextSrc && focusNextSrc === src) {
      focusNextSrc = null;
      input.current?.focus();
    }
  }, [src]);

  const missing = !alt.trim();
  return (
    <NodeViewWrapper className="my-6" data-drag-handle>
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview of an arbitrary body image */}
      <img src={src} alt={alt} className={`w-full rounded-xl ${selected ? "ring-2 ring-forest-500" : ""}`} draggable={false} />
      <label contentEditable={false} className="mt-2 flex items-center gap-2 text-sm">
        <span className={`shrink-0 text-xs font-semibold ${missing ? "text-amber-700" : "text-gray-500"}`}>Mô tả ảnh (alt)</span>
        <input
          ref={input}
          value={alt}
          readOnly={!editor.isEditable}
          onChange={(e) => updateAttributes({ alt: e.target.value })}
          onBlur={(e) => e.target.value !== e.target.value.trim() && updateAttributes({ alt: e.target.value.trim() })}
          onKeyDown={(e) => {
            // Enter would submit the post form; instead go back to writing, just below the image.
            if (e.key !== "Enter") return;
            e.preventDefault();
            const pos = getPos();
            if (typeof pos !== "number") return;
            const { state, view } = editor;
            view.dispatch(state.tr.setSelection(TextSelection.near(state.doc.resolve(pos + node.nodeSize))));
            view.focus();
          }}
          placeholder="Ảnh này cho thấy gì? Ví dụ: Thác Dray Nur mùa mưa nhìn từ chân thác"
          className={`min-w-0 flex-1 rounded-lg border px-3 py-1.5 text-sm focus:border-forest-500 focus:outline-none ${missing ? "border-amber-400 bg-amber-50/60" : "border-gray-300"}`}
        />
      </label>
    </NodeViewWrapper>
  );
}

export const EditorImage = ImageExtension.extend({
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});
