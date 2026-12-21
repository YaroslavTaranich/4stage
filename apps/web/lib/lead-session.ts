import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { secret } from "./form-context";

const cookie = "lead-session";
const lifetime = 86400;

export function digest(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export function sessionKey(req: NextRequest) {
  const value = req.cookies.get(cookie)?.value ?? "";
  const [id, expires, signature] = value.split(".");
  if (value !== `${id}.${expires}.${signature}` || !id || !signature || !(Number(expires) > Date.now())) return null;
  const expected = Buffer.from(digest(`session:${id}.${expires}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(expected, actual)) return null;
  return digest(`key:${id}`);
}

export function issueSession(req: NextRequest) {
  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (!sessionKey(req)) {
    const value = `${randomUUID()}.${Date.now() + lifetime * 1000}`;
    response.cookies.set(cookie, `${value}.${digest(`session:${value}`)}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: lifetime,
      path: "/",
    });
  }
  return response;
}
