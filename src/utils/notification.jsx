import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

// How long a notification stays on screen (milliseconds).
export const NOTIFICATION_TIMEOUT = 1500;

// The newest notifications shown at the same time.
const MAX_VISIBLE = 4;

let items = [];
let nextId = 1;
const listeners = new Set();
const timers = new Map();

const emit = () => {
  const snapshot = [...items];
  listeners.forEach((listener) => listener(snapshot));
};

const remove = (id) => {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  items = items.filter((item) => item.id !== id);
  emit();
};

const textOf = (message) => {
  if (typeof message === "string") return message;
  if (message && typeof message.message === "string") return message.message;
  if (message === null || message === undefined) return "";
  return String(message);
};

const push = (type, message) => {
  const id = nextId++;
  items = [
    ...items.slice(-(MAX_VISIBLE - 1)),
    { id, type, message: textOf(message) },
  ];
  emit();
  timers.set(
    id,
    setTimeout(() => remove(id), NOTIFICATION_TIMEOUT),
  );
  return id;
};

export const toast = {
  success: (message) => push("success", message),
  error: (message) => push("error", message),
  dismiss: remove,
  remove,
};

function Icon({ type }) {
  if (type === "error") {
    return (
      <svg
        viewBox="0 0 20 20"
        className="w-5 h-5 shrink-0 text-rose-600"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-1-5a1 1 0 1 1 2 0 1 1 0 0 1-2 0Zm1-9a1 1 0 0 0-1 1v4a1 1 0 1 0 2 0V5a1 1 0 0 0-1-1Z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-5 h-5 shrink-0 text-emerald-600"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.7-9.3a1 1 0 0 0-1.4-1.4L9 10.6 7.7 9.3a1 1 0 0 0-1.4 1.4l2 2a1 1 0 0 0 1.4 0l4-4Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function NotificationCard({ item }) {
  const isError = item.type === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`pointer-events-auto flex items-start gap-3 rounded-xl border-l-4 bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200 ${
        isError ? "border-rose-500" : "border-emerald-500"
      }`}
    >
      <Icon type={item.type} />
      <p
        className={`text-sm font-medium break-words ${
          isError ? "text-rose-800" : "text-emerald-800"
        }`}
      >
        {item.message}
      </p>
    </div>
  );
}

/**
 * Shows the notifications. Drop-in replacement for react-hot-toast's Toaster.
 */
export function Toaster() {
  const [visible, setVisible] = useState(items);

  useEffect(() => {
    listeners.add(setVisible);
    setVisible([...items]);
    return () => listeners.delete(setVisible);
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-[min(22rem,calc(100vw-2rem))] pointer-events-none"
    >
      {visible.map((item) => (
        <NotificationCard key={item.id} item={item} />
      ))}
    </div>,
    document.body,
  );
}

export default toast;

// During development, reload the page when this file changes. Without this,
// pages can hold the old toast store while the Toaster listens on a new one,
// and then no message shows.
if (import.meta.hot) {
  import.meta.hot.accept(() => {
    window.location.reload();
  });
}
