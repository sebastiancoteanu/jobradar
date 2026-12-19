export function isOwner(
  user: { email?: string; email_confirmed_at?: string } | null,
  email?: string,
) {
  return Boolean(
    email?.trim() &&
    user?.email_confirmed_at &&
    user.email?.toLowerCase() === email.trim().toLowerCase(),
  );
}
