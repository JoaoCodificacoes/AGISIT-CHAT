import AuthForm from '../components/AuthForm';

export default function RegisterPage() {
  return (
    <section className="card" style={{ margin: '40px auto', maxWidth: 520 }}>
      <h2>Create account</h2>
      <AuthForm mode="register" />
      <p className="inline-links" style={{ marginTop: 12 }}>Already have an account? <a href="/login">Sign in</a></p>
    </section>
  );
}
