import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { setSessionCookie, signSession } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validations/auth";
import { logIn } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await readJson(request));
    const user = await logIn(input);
    await setSessionCookie(
      await signSession({ userId: user.id, role: user.role }),
    );
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
