import type { FormEvent } from 'react';

export type AuthMode = 'login' | 'register';

type AuthPageProps = {
  mode: AuthMode;
  message: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onNavigate: (path: string) => void;
};

/** The authentication screen is kept separate from routing and API logic. */
export function AuthPage({
  mode,
  message,
  onSubmit,
  onNavigate,
}: AuthPageProps) {
  const isRegistering = mode === 'register';
  const inputClass =
    'w-full rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-4 text-[#25352c] outline-none focus:border-[#b0643f]';

  return (
    <main className="min-h-screen bg-[#f8f4ed] px-6 py-8 text-[#25352c] sm:py-12">
      <div className="mx-auto grid min-h-[760px] max-w-6xl overflow-hidden rounded-[2rem] border border-[#e3d6c4] bg-[#fffdf9] shadow-2xl lg:grid-cols-2">
        <section className="hidden flex-col justify-between bg-[#294c3c] p-12 text-[#fffaf2] lg:flex">
          <button
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 self-start text-left"
          >
            <img
              src="/auctra-mark.svg"
              alt="Auctra"
              className="h-12 w-12 rounded-xl"
            />
            <span className="font-serif text-4xl font-black">Auctra.</span>
          </button>
          <div>
            <p className="text-sm font-bold tracking-[0.2em] text-[#f3cf92]">
              THE ART OF THE AUCTION
            </p>
            <h1 className="mt-5 max-w-md font-serif text-6xl font-black leading-[.95]">
              Every remarkable object deserves its next chapter.
            </h1>
            <p className="mt-7 max-w-sm text-lg leading-8 text-[#d8e1d8]">
              Buy and sell exceptional pieces through a fair, real-time auction
              experience.
            </p>
          </div>
          <p className="text-sm text-[#c9d5ca]">
            Verified sellers · Private maximums · Secure delivery
          </p>
        </section>

        <section className="flex items-center justify-center p-7 sm:p-12">
          <div className="w-full max-w-md">
            <button
              onClick={() => onNavigate('/')}
              className="rounded-full border border-[#d7c9b8] bg-[#fffdf9] px-4 py-2 text-sm font-bold text-[#4c6255] shadow-sm"
            >
              ← Browse auctions
            </button>
            <div className="mt-9">
              <p className="text-sm font-bold tracking-[0.18em] text-[#b0643f]">
                AUCTRA ACCOUNT
              </p>
              <h1 className="mt-3 font-serif text-5xl font-black">
                {isRegistering ? 'Create your account' : 'Welcome back'}
              </h1>
              <p className="mt-3 text-[#766857]">
                {isRegistering
                  ? 'Start buying or selling remarkable lots.'
                  : 'Sign in to continue your auction journey.'}
              </p>
            </div>

            <form className="mt-9 space-y-5" onSubmit={onSubmit}>
              {isRegistering && (
                <>
                  <input
                    name="displayName"
                    required
                    minLength={2}
                    placeholder="Display name"
                    className={inputClass}
                  />
                  <select name="role" className={inputClass}>
                    <option value="BUYER">I want to buy</option>
                    <option value="SELLER">I want to sell</option>
                  </select>
                </>
              )}
              <input
                name="email"
                required
                type="email"
                placeholder="Email address"
                className={inputClass}
              />
              <input
                name="password"
                required
                minLength={8}
                type="password"
                placeholder="Password (at least 8 characters)"
                className={inputClass}
              />
              <button className="w-full rounded-xl bg-[#c36b45] p-4 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#a95334]">
                {isRegistering ? 'Create my account' : 'Sign in securely'}
              </button>
            </form>

            {message && (
              <p className="mt-5 rounded-xl bg-[#f8e4d9] p-4 text-sm text-[#924427]">
                {message}
              </p>
            )}
            <p className="mt-8 text-sm text-[#766857]">
              {isRegistering ? 'Already have an account?' : 'New to Auctra?'}{' '}
              <button
                className="font-bold text-[#b0643f] underline underline-offset-4"
                onClick={() =>
                  onNavigate(isRegistering ? '/login' : '/register')
                }
              >
                {isRegistering ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
