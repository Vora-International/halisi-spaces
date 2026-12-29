// Opens a private link: the person has picked a password, so their sign-in is made and tied to their name.
// A link is a long random word, works once and for 7 days. The admin makes it (public.invite); nothing else can.
import { createClient } from 'npm:@supabase/supabase-js@2';
const say = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
Deno.serve(async (req) => {
  if (req.method !== 'POST') return say(405, { message: 'Not possible.' });
  const { token, password } = await req.json().catch(() => ({}));
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return say(400, { message: 'This link is not right. Ask Halisi for a new one.' });
  if (typeof password !== 'string' || password.length < 10 || password.length > 72) return say(400, { message: 'Please use 10 to 72 letters.' });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: who, error } = await db.rpc('claim_invite', { token });
  if (error) return say(500, { message: 'Something went wrong. Try again.' });
  if (!who) return say(410, { message: 'This link was used already, or is too old. Ask Halisi for a new one.' });
  const { data: old } = await db.rpc('uid_of', { mail: who.email });
  const r = old
    ? await db.auth.admin.updateUserById(old, { password, email_confirm: true })
    : await db.auth.admin.createUser({ email: who.email, password, email_confirm: true });
  // when it fails, the link is given back so they can try again
  await db.rpc('finish_invite', { token, uid: r.error ? null : r.data.user!.id });
  if (r.error) return say(400, { message: /pwned|weak|leaked/i.test(r.error.message) ? 'That password is easy to guess. Try another.' : 'We could not save it. Try again.' });
  return say(200, { email: who.email });
});
