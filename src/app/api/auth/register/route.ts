import { Prisma, Role } from "@prisma/client";
import { registrationSchema } from "@/lib/auth/validation";
import { hashPassword } from "@/lib/auth/password";
import { recordRegistrationAttempt } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "Invalid request body." }, { status: 400 });
    }
    throw error;
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return Response.json(
      {
        error: "Please correct the highlighted fields.",
        errors: {
          name: errors.name?.[0],
          email: errors.email?.[0],
          password: errors.password?.[0],
          confirmPassword: errors.confirmPassword?.[0],
        },
      },
      { status: 400 },
    );
  }

  const { name, email, password } = parsed.data;
  if (await recordRegistrationAttempt(email)) {
    return Response.json(
      { error: "Too many signup attempts. Please try again in one hour." },
      { status: 429 },
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: Role.STUDENT,
      },
      select: { id: true },
    });

    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json(
        { error: "An account with that email already exists. Try logging in." },
        { status: 409 },
      );
    }

    throw error;
  }
}
