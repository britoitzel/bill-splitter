// Shown when .env.local is missing the Supabase settings.
export default function SetupNotice() {
  return (
    <section className="card notice">
      <h2>Supabase isn&apos;t set up yet</h2>
      <p>
        Copy <code>.env.local.example</code> to <code>.env.local</code>, fill in your Supabase
        project URL and anon key, then restart <code>npm run dev</code>.
      </p>
    </section>
  );
}
