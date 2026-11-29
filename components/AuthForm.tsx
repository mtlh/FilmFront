import { Auth, ThemeSupa } from "@supabase/auth-ui-react";

type Props = {
  supabaseClient: any;
  brand?: string;
  brandAccent?: string;
  messageText?: string;
};

export default function AuthForm({
  supabaseClient,
  brand = "red",
  brandAccent = "darkred",
  messageText = "black",
}: Props) {
  return (
    <Auth
      supabaseClient={supabaseClient}
      appearance={{
        theme: ThemeSupa,
        variables: {
          default: {
            colors: {
              brand,
              brandAccent,
              messageText,
            },
          },
        },
      }}
    />
  );
}
