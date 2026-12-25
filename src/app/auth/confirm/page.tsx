import type { Metadata } from "next";
import { AuthUtilityPage } from "@/components/auth/auth-utility-page";
import { confirmAuthEmail } from "@/server/auth/actions";

export const metadata: Metadata = { title: "Confirm email | Off Campus", referrer: "no-referrer" };

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string | string[]; type?: string | string[] }>;
}) {
  const { token_hash: token, type } = await searchParams;
  const valid = typeof token === "string" && token.length >= 16 && token.length <= 512 && (type === "email" || type === "recovery");

  return (
    <AuthUtilityPage
      title={type === "recovery" ? "Continue to password reset" : "Confirm your email"}
      description={valid ? "Use the button below to continue to Off Campus." : "This link is incomplete. Go back to log in or request another password reset email."}>
      {valid && (
        <form action={confirmAuthEmail.bind(null, type, token)}>
          <button className="w-full rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary hover:bg-primary-hover" type="submit">
            {type === "recovery" ? "Continue" : "Confirm email"}
          </button>
        </form>
      )}
    </AuthUtilityPage>
  );
}
