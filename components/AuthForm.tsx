import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';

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
  messageText,
}: Props) {
  const colors: Record<string, string> = { brand, brandAccent };
  if (messageText) colors.messageText = messageText;

  return (
    <Auth
      supabaseClient={supabaseClient}
      appearance={{
        theme: ThemeSupa,
        variables: {
          default: {
            colors,
          },
        },
      }}
    />
  );
}
