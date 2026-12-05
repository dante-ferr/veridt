export type VideoCommand =
  | { type: "move"; x: number; y: number }
  | { type: "press"; x: number; y: number; count: number }
  | { type: "release"; x: number; y: number; count: number }
  | { type: "scroll"; dx: number; dy: number }
  | { type: "key"; key: string }
  | { type: "text"; text: string }
  | { type: "navigate"; url: string }
  | { type: "back" }
  | { type: "reload" };

export type VideoMessage =
  | { type: "ready"; title: string; url: string; startedAt: string }
  | { type: "frame"; data: string; url: string; pages: number }
  | { type: "cursor"; cursor: string }
  | { type: "end"; reason: string };

export const videoViewport = { width: 1280, height: 720 };

export function openVideoSocket(recordId: string): WebSocket {
  const protocol = window.location.protocol === "https:" ? "wss" : "ws";
  return new WebSocket(
    `${protocol}://${window.location.host}/v1/captures/${recordId}/session`,
  );
}
