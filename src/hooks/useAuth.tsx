/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const BASE_URL = "";
async function ensureOk(res: Response) {
  if (!res.ok) {
    const raw = (await res.text()) || res.statusText;
    try {
      const json = JSON.parse(raw);
      throw new Error(json.message || raw);
    } catch (err) {
      throw err instanceof SyntaxError ? new Error(raw) : err;
    }
  }
}

async function ns(
  method: string,
  url: string,
  payload?: unknown
): Promise<Response> {
  const res = await fetch(BASE_URL + url, {
    method,
    headers: payload
      ? {
          "Content-Type": "application/json",
        }
      : {},
    body: payload ? JSON.stringify(payload) : undefined,
    credentials: "include",
  });

  await ensureOk(res);
  return res;
}
// HOOK AUTH
export default function useAuth() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery<any | null>({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      try {
        const res = await ns("GET", "/api/auth/me");
        const json = await res.json();
        return json.user ?? null;
      } catch (err: any) {
        const msg = err?.message as string | undefined;
        if (msg && msg.includes("401")) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await ns("POST", "/api/auth/logout");
      return res.json();
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.invalidateQueries({
        queryKey: ["/api/auth/me"],
      });
    },
  });

  return {
    user: data ?? null,
    isLoading,
    isAuthenticated: !!data,
    logout: logoutMutation.mutate,
    logoutAsync: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
    error,
  };
}
