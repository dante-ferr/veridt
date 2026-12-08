import { useCallback, useEffect, useRef, useState } from "react";
import { refreshAccessToken } from "@/lib/http";
import {
  openVideoSocket,
  type VideoCommand,
  type VideoMessage,
} from "@/services/video-session";

type VideoSessionState = {
  status: "connecting" | "live" | "ended";
  reason?: string;
  title?: string;
  startedAt?: string;
  url?: string;
  frame?: string;
  pages: number;
  cursor?: string;
};

export function useVideoSession(recordId: string) {
  const socket = useRef<WebSocket | null>(null);
  const [state, setState] = useState<VideoSessionState>({
    status: "connecting",
    pages: 0,
  });

  useEffect(() => {
    let left = false;
    refreshAccessToken().then((token) => {
      if (left || !token) return;
      const opened = openVideoSocket(recordId);
      socket.current = opened;
      opened.onopen = () => opened.send(JSON.stringify({ token }));
      opened.onmessage = (event) => {
        const message = JSON.parse(event.data) as VideoMessage;
        setState((current) => {
          if (message.type === "ready") {
            const { title, url, startedAt } = message;
            return { ...current, status: "live", title, url, startedAt };
          }
          if (message.type === "frame") {
            const { data, url, pages } = message;
            return { ...current, frame: data, url, pages };
          }
          if (message.type === "cursor")
            return { ...current, cursor: message.cursor };
          return { ...current, status: "ended", reason: message.reason };
        });
      };
      opened.onclose = () => {
        if (!left) setState((current) => ({ ...current, status: "ended" }));
      };
    });
    return () => {
      left = true;
      socket.current?.close();
    };
  }, [recordId]);

  const send = useCallback((command: VideoCommand) => {
    if (socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(JSON.stringify(command));
  }, []);

  return { ...state, send };
}
