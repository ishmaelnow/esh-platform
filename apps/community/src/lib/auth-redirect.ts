export function communitySignInRedirect(origin: string, native: boolean): string {
  return native ? "com.esh.community://auth/callback" : `${origin}/auth/callback`;
}
