import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@shared/hooks/useAuth";
import { supabase } from "@shared/integrations/supabase/client";

export function AccountWelcomeEmail() {
  const { user } = useAuth();

  useQuery({
    queryKey: ["account-welcome-email", user?.id],
    enabled: Boolean(user?.id && user.email_confirmed_at && !user.is_anonymous),
    queryFn: async () => {
      const { error } = await supabase.functions.invoke("account-welcome");
      if (error) throw error;
      return true;
    },
    staleTime: Infinity,
  });

  return null;
}
