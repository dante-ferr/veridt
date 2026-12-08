import { redirect, type MiddlewareFunction } from "react-router";
import { loginPathWithNext } from "@/lib/next-path";
import { ensureSession } from "./ensure-session";

export const requireSession: MiddlewareFunction = async ({ request }) => {
  if (await ensureSession()) return;
  const { pathname, search } = new URL(request.url);
  throw redirect(loginPathWithNext(`${pathname}${search}`));
};
