import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { setSessionCookie, signSession } from "@/lib/auth/session";
import { signupSchema } from "@/lib/validations/auth";
import { signUp } from "@/services/auth.service";

export async function POST(request: Request) {
  try {
    const input = signupSchema.parse(await readJson(request));
    const user = await signUp(input);
    await setSessionCookie(
      await signSession({ userId: user.id, role: user.role }),
    );
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
