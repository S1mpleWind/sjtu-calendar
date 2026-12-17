import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { CalendarOccurrence, SjtuCourseOccurrence } from "./lib/backend";
import { clockTime, dateInTimezone, dayMinutes, layoutOverlaps } from "./lib/calendar-days";
import "./day-column.css";

export type Span = { start: number; end: number };
type Gesture = {
  id: number;
  mode: "create" | "move" | "start" | "end";
  anchor: number;
  pointerY: number;
  initial: Span;
  item?: CalendarOccurrence;
};
type Props = {
  date: string;
  timezone: string;
  items: CalendarOccurrence[];
  courses: SjtuCourseOccurrence[];
  working: boolean;
  onOpen: (item: CalendarOccurrence) => void;
  onOpenCourse: (course: SjtuCourseOccurrence) => void;
  onQuickCreate: (span: Span, title: string) => Promise<boolean>;
  onReschedule: (item: CalendarOccurrence, span: Span) => void;
};

const scale = 1.6;
const step = 15;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const snap = (n: number) => Math.round(n / step) * step;
const label = ({ start, end }: Span) => clockTime(start) + " – " + clockTime(end);
const position = ({ start, end }: Span) => ({ top: start * scale, height: (end - start) * scale });

function selection({ mode, anchor, initial }: Gesture, minute: number): Span {
  const { start, end } = initial;
  const delta = snap(minute - anchor);
  if (mode === "move") {
    const shift = clamp(delta, -start, 1440 - end);
    return { start: start + shift, end: end + shift };
  }
  if (mode === "start") return { start: clamp(start + delta, 0, end - step), end };
  if (mode === "end") return { start, end: clamp(end + delta, start + step, 1440) };
  const from = clamp(snap(Math.min(anchor, minute)), 0, 1440 - step);
  return { start: from, end: clamp(snap(Math.max(anchor, minute)), from + step, 1440) };
}

export default function DayColumn({ date, timezone, items, courses, working, onOpen, onOpenCourse, onQuickCreate, onReschedule }: Props) {
  const scroll = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const dragged = useRef(false);
  const [preview, setPreview] = useState<Span | null>(null);
  const [draft, setDraft] = useState<Span | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const nextBlock = useRef<Span | null>(null);

  function add(span: Span) {
    if (working) return;
    if (saving.current) nextBlock.current = span;
    else setDraft(span);
  }
  async function commit() {
    if (!draft || saving.current) return;
    const title = input.current?.value.trim();
    if (!title) { setDraft(null); return; }
    saving.current = true;
    if (input.current) input.current.readOnly = true;
    const saved = await onQuickCreate(draft, title);
    saving.current = false;
    const next = nextBlock.current;
    nextBlock.current = null;
    if (input.current) {
      input.current.readOnly = false;
      if (saved) input.current.value = "";
      if (!saved || next) input.current.focus();
    }
    if (saved) setDraft(next);
  }
  const timed = [...items.filter(item => !item.allDay && item.category !== "deadline"), ...courses];
  const layout = layoutOverlaps(timed);

  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 7 * 60 * scale;
    function cancel() {
      gesture.current = null;
      setPreview(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && gesture.current) {
        dragged.current = true;
        cancel();
      }
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", cancel);
    };
  }, []);

  function minuteAt(y: number) {
    return clamp((y - grid.current!.getBoundingClientRect().top) / scale, 0, 1440);
  }
  function scrollAtEdge(drag: Gesture) {
    const pane = scroll.current;
    if (!pane || gesture.current !== drag) return;
    if (dragged.current) {
      const { top, bottom } = pane.getBoundingClientRect();
      const distance = Math.min(0, drag.pointerY - top - 32) + Math.max(0, drag.pointerY - bottom + 32);
      const before = pane.scrollTop;
      pane.scrollTop += clamp(distance / 4, -12, 12);
      if (before !== pane.scrollTop) setPreview(selection(drag, minuteAt(drag.pointerY)));
    }
    requestAnimationFrame(() => scrollAtEdge(drag));
  }
  function begin(event: PointerEvent<HTMLElement>, mode: Gesture["mode"], initial: Span, item?: CalendarOccurrence) {
    if (working || event.button !== 0 || gesture.current) return;
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { mode, initial, item, pointerY: event.clientY, anchor: minuteAt(event.clientY), id: event.pointerId };
    scrollAtEdge(gesture.current);
  }
  function track(event: PointerEvent, finish = false) {
    const drag = gesture.current;
    if (!drag || event.pointerId !== drag.id) return;
    drag.pointerY = event.clientY;
    const minute = minuteAt(drag.pointerY);
    if (Math.abs(minute - drag.anchor) * scale >= 5) dragged.current = true;
    const span = selection(drag, minute);
    if (!finish) {
      if (dragged.current) setPreview(span);
      return;
    }
    gesture.current = null;
    setPreview(null);
    if (!dragged.current) return;
    if (drag.mode === "create") add(span);
    else if (!drag.item) setDraft(span);
    else if (span.start !== drag.initial.start || span.end !== drag.initial.end) onReschedule(drag.item, span);
  }

  return <div className="week-scroll" ref={scroll}>
    <div className="day-grid" style={{ height: 1440 * scale }}>
      <div className="time-gutter">{Array.from({ length: 24 }, (_, hour) =>
        <span key={hour} style={{ top: hour * 60 * scale + 3 }}>{clockTime(hour * 60)}</span>)}</div>
      <div className="day-track" ref={grid}
        onPointerDown={e => { if (e.target === e.currentTarget) begin(e, "create", { start: 0, end: 0 }); }}
        onPointerMove={e => track(e)} onPointerUp={e => track(e, true)}
        onPointerCancel={() => { gesture.current = null; setPreview(null); }}
        onLostPointerCapture={e => {
          if (gesture.current?.id === e.pointerId) { gesture.current = null; setPreview(null); }
        }}
        onClick={e => {
          if (e.target !== e.currentTarget || dragged.current || working) return;
          const start = Math.min(1440 - step, snap(minuteAt(e.clientY)));
          add({ start, end: Math.min(start + 60, 1440) });
        }}>
        {timed.map(item => {
          const span = dayMinutes(item, date, timezone);
          if (span.end <= span.start) return null;
          const course = "courseId" in item;
          const editable = !course && span.end - span.start >= step &&
            dateInTimezone(new Date(item.startUtc), timezone) === date &&
            dateInTimezone(new Date(Date.parse(item.endUtc) - 1), timezone) === date;
          const { column, columns } = layout.get(item.occurrenceId)!;
          return <div className="day-slot" key={item.occurrenceId} style={{
            ...position(span), left: column * 100 / columns + "%", width: 100 / columns + "%",
          }}>
            <button type="button" className={course ? "day-card course-block" : "day-card"} style={{ borderLeftColor: item.color }}
              title={item.title + " · " + label(span)} disabled={working}
              onPointerDown={e => {
                dragged.current = false;
                if (!editable) return;
                const edge = (e.target as HTMLElement).dataset.edge;
                begin(e, edge === "start" || edge === "end" ? edge : "move", span, item);
              }}
              onClick={e => {
                if (e.detail && dragged.current) return;
                if (course) onOpenCourse(item);
                else onOpen(item);
              }}>
              {editable && <i data-edge="start" />}
              <strong>{item.title}{course && item.note && " ★"}</strong>
              <span>{label(span)}</span>
              {item.location && <small>{item.location}</small>}
              {editable && <i data-edge="end" />}
            </button>
            {course && <button className="course-add" type="button" aria-label={item.title + " 同时段新建日程"}
              title="在这节课的时间新建日程" onClick={() => add(span)}>＋</button>}
          </div>;
        })}
        {draft && <div className="day-card day-draft" style={position(draft)}
          onPointerDown={e => {
            const edge = (e.target as HTMLElement).dataset.edge;
            if (e.target === input.current) return;
            if (edge !== "start" && edge !== "end") { e.preventDefault(); input.current?.focus(); return; }
            e.preventDefault();
            if (!saving.current) begin(e, edge, draft);
          }}>
          <i data-edge="start" />
          <input autoFocus ref={input} aria-label="事项标题" placeholder="输入事项" maxLength={160}
            onBlur={() => void commit()}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || saving.current) return;
              if (e.key === "Enter") { e.preventDefault(); void commit(); }
              if (e.key === "Escape" && !gesture.current) setDraft(null);
            }} />
          <span>{label(draft)}</span>
          <i data-edge="end" />
        </div>}
        {preview && <div className="day-preview" style={position(preview)}>{label(preview)} · {preview.end - preview.start} 分钟</div>}
      </div>
    </div>
  </div>;
}
