import AuthForm from '../components/AuthForm';

export default function LoginPage() {
  return (
    <section className="card" style={{ margin: '40px auto', maxWidth: 520 }}>
      <h2>Sign in</h2>
      <AuthForm mode="login" />
      <p className="inline-links" style={{ marginTop: 12 }}>No account? <a href="/register">Create one</a></p>
    </section>
  );
}
