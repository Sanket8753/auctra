import type { ReactNode } from 'react';

export function SignInRequired({ onSignIn }: { onSignIn: () => void }) {
  return (
    <section className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-serif text-3xl font-bold">Sign in required</h1>
      <p className="mt-3 text-[#6d746c]">
        This page is available only to a signed-in Auctra user.
      </p>
      <button
        onClick={onSignIn}
        className="mt-6 rounded-xl bg-[#c36b45] px-5 py-3 font-bold text-white"
      >
        Sign in
      </button>
    </section>
  );
}

export function RoleRequired({
  children,
  allowed,
  currentRole,
}: {
  children: ReactNode;
  allowed: string;
  currentRole?: string;
}) {
  if (currentRole === allowed) return <>{children}</>;
  return (
    <p className="p-10 text-center text-[#6d746c]">
      This page is for {allowed.toLowerCase()} accounts.
    </p>
  );
}
