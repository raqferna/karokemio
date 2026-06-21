import { auth, signIn } from "@/auth";
import MusicApp from "./MusicApp";

export default async function HomePage() {
  const session = await auth();
  if (!session?.user) {
    return (
      <div className="grid min-h-screen place-items-center px-4">
        <div className="glass-strong w-full max-w-md rounded-3xl p-8 text-center animate-fade-up">
          <h1 className="text-2xl font-semibold text-white">
            Music &amp; Lyrics Manager
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Guarda tu música y letras en Google Drive. Al volver a entrar,
            reconstruimos tu catálogo desde la carpeta{" "}
            <em>Music Lyrics Manager</em>.
          </p>
          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/" });
            }}
            className="mt-6"
          >
            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-3 text-sm font-medium text-white shadow-lg shadow-violet-500/30 transition hover:scale-[1.02]"
            >
              Iniciar sesión con Google
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <MusicApp user={session.user} />;
}
