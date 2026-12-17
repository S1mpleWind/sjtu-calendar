import { useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from "react";
import type { CalendarOccurrence } from "./lib/backend";
import { clockTime } from "./lib/calendar-days";
import type { Span } from "./DayColumn";

type Props = {
  item: CalendarOccurrence;
  span: Span;
  style: CSSProperties;
  editable: boolean;
  working: boolean;
  children: ReactNode;
  onOpen: () => void;
  onResize: (item: CalendarOccurrence, span: Span) => void;
};

export default function WeekEvent({ item, span, style, editable, working, children, onOpen, onResize }: Props) {
  const drag = useRef<{ id: number; y: number; edge: "start" | "end" } | null>(null);
  const moved = useRef(false);
  const [preview, setPreview] = useState<Span | null>(null);
  function cancel() { drag.current = null; setPreview(null); }
  function begin(event: PointerEvent<HTMLButtonElement>) {
    moved.current = false;
    const edge = (event.target as HTMLElement).dataset.edge;
    if (!editable || working || event.button !== 0 || (edge !== "start" && edge !== "end")) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, y: event.clientY, edge };
  }
  function track(event: PointerEvent<HTMLButtonElement>, finish = false) {
    const active = drag.current;
    if (!active || active.id !== event.pointerId) return;
    const delta = Math.round((event.clientY - active.y) / 64 * 60 / 15) * 15;
    if (Math.abs(event.clientY - active.y) > 3) moved.current = true;
    const next = active.edge === "start"
      ? { start: Math.min(span.end - 15, Math.max(7 * 60, span.start + delta)), end: span.end }
      : { start: span.start, end: Math.max(span.start + 15, Math.min(1440, span.end + delta)) };
    if (!finish) { if (moved.current) setPreview(next); return; }
    cancel();
    if (moved.current && (next.start !== span.start || next.end !== span.end)) onResize(item, next);
  }
  return <button type="button" className="event-block resizable-week-event" disabled={working}
    style={preview ? { ...style, top: (preview.start / 60 - 7) * 64, height: (preview.end - preview.start) / 60 * 64, zIndex: 4 } : style}
    onPointerDown={begin} onPointerMove={event => track(event)} onPointerUp={event => track(event, true)}
    onPointerCancel={cancel} onLostPointerCapture={cancel}
    onKeyDown={event => { if (event.key === "Escape" && drag.current) { moved.current = true; cancel(); } }}
    onClick={event => { if (!moved.current && !(event.target as HTMLElement).dataset.edge) onOpen(); }}>
    {children}
    {preview && <span className="week-resize-time">{clockTime(preview.start)}–{clockTime(preview.end)}</span>}
    {editable && <><i data-edge="start" title="拖动调整开始时间" /><i data-edge="end" title="拖动调整结束时间" /></>}
  </button>;
}
