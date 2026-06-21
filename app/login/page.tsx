import { signIn } from "@/auth";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="glass-strong w-full max-w-md rounded-3xl p-8 text-center">
        <h1 className="text-xl font-semibold text-white">Iniciar sesión</h1>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/" });
          }}
          className="mt-4"
        >
          <button
            type="submit"
            className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-2.5 text-sm font-medium text-white"
          >
            Continuar con Google
          </button>
        </form>
      </div>
    </div>
  );
}
