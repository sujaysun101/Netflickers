import { hash, compare } from 'bcryptjs';

export async function hashPassword(password: string): Promise<string> {
  return await hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return await compare(password, hashedPassword);
}

// Helper to get user session
export async function getServerSession() {
  const { getServerSession } = await import('next-auth/next');
  const { authOptions } = await import('@/app/api/auth/[...nextauth]/route');
  return getServerSession(authOptions);
}
