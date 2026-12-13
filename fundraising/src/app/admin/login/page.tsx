import LoginForm from "./LoginForm";
export const metadata = { title: "כניסה לניהול", robots: { index: false } };
export default function Login() {
  return (
    <main className="grid min-h-screen place-items-center bg-navy-900 p-5">
      <div className="card w-full max-w-sm">
        <h1 className="mb-6 text-center text-2xl font-black">כניסה לאזור הניהול</h1>
        <LoginForm />
      </div>
    </main>
  );
}
