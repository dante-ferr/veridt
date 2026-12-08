import { useEffect, useRef } from "react";
import { videoViewport, type VideoCommand } from "@/services/video-session";

const modifiers = ["Control", "Alt", "Meta"] as const;

function RemoteScreen({
  frame,
  cursor,
  onCommand,
}: {
  frame: string;
  cursor?: string;
  onCommand: (command: VideoCommand) => void;
}) {
  const screen = useRef<HTMLImageElement>(null);

  const lastMove = useRef(0);
  const lastPress = useRef(-1000);
  const clicks = useRef(1);
  const keyboard = useRef<HTMLTextAreaElement>(null);

  function sendText(field: HTMLTextAreaElement) {
    if (field.value) onCommand({ type: "text", text: field.value.slice(0, 1000) });
    field.value = "";
  }

  function position(event: React.PointerEvent<HTMLImageElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = (value: number, size: number, max: number) =>
      Math.max(0, Math.min(max, Math.round((value / size) * max)));
    return {
      x: scale(event.clientX - box.left, box.width, videoViewport.width),
      y: scale(event.clientY - box.top, box.height, videoViewport.height),
    };
  }

  // React's wheel listener is passive and cannot stop the page from scrolling.
  useEffect(() => {
    const element = screen.current;
    if (!element) return;
    const scroll = (event: WheelEvent) => {
      event.preventDefault();
      const clamp = (value: number) => Math.max(-2000, Math.min(2000, value));
      onCommand({
        type: "scroll",
        dx: clamp(event.deltaX),
        dy: clamp(event.deltaY),
      });
    };
    element.addEventListener("wheel", scroll, { passive: false });
    return () => element.removeEventListener("wheel", scroll);
  }, [onCommand]);

  return (
    <div className="relative focus-within:ring-3 focus-within:ring-seal">
      <img
        ref={screen}
        src={`data:image/jpeg;base64,${frame}`}
        alt="Tela do navegador que roda no servidor do Veridit"
        draggable={false}
        className="block w-full touch-none select-none"
        style={{ cursor }}
        onPointerMove={(event) => {
          // About 20 moves a second are enough for hover effects.
          if (event.timeStamp - lastMove.current < 50) return;
          lastMove.current = event.timeStamp;
          onCommand({ type: "move", ...position(event) });
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          // Keeps the browser from dragging the image or moving the focus.
          event.preventDefault();
          // The release is received even outside the image.
          event.currentTarget.setPointerCapture(event.pointerId);
          keyboard.current?.focus({ preventScroll: true });
          clicks.current =
            event.timeStamp - lastPress.current < 400
              ? Math.min(3, clicks.current + 1)
              : 1;
          lastPress.current = event.timeStamp;
          onCommand({
            type: "press",
            count: clicks.current,
            ...position(event),
          });
        }}
        onPointerUp={(event) => {
          if (event.button !== 0) return;
          onCommand({
            type: "release",
            count: clicks.current,
            ...position(event),
          });
        }}
      />
      {/* Accents are only composed inside a text field, so a hidden one takes the keyboard. */}
      <textarea
        ref={keyboard}
        aria-label="Teclado do navegador remoto"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="pointer-events-none absolute top-0 left-0 size-px resize-none opacity-0"
        onKeyDown={(event) => {
          const { key } = event;
          if (event.nativeEvent.isComposing) return;
          if (/^(Control|Alt|Meta|Shift|AltGraph|Dead|Process|Compose|Unidentified)$/.test(key)) return;
          const held = modifiers.filter((name) => event.getModifierState(name));
          // Plain characters arrive through the input events.
          if ([...key].length === 1 && held.length === 0) return;
          event.preventDefault();
          onCommand({ type: "key", key: [...held, key].join("+") });
        }}
        onInput={(event) => {
          if (!(event.nativeEvent as InputEvent).isComposing)
            sendText(event.currentTarget);
        }}
        onCompositionEnd={(event) => sendText(event.currentTarget)}
      />
    </div>
  );
}

export { RemoteScreen };
