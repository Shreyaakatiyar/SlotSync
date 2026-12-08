import { ApiError } from "@/lib/api/errors";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";
import type { LoginInput, SignupInput } from "@/lib/validations/auth";

const userSelect = { id: true, email: true, name: true, role: true } as const;

const dummyHash = hashPassword("this-is-not-a-real-password");

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

export async function signUp(input: SignupInput) {
  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
      },
      select: userSelect,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "An account with this email already exists");
    }
    throw error;
  }
}

export async function logIn(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  const isValid = await verifyPassword(
    user ? user.passwordHash : await dummyHash,
    input.password,
  );

  if (!user || !isValid) throw new ApiError(401, "Invalid email or password");

  return { id: user.id, email: user.email, name: user.name, role: user.role };
}
