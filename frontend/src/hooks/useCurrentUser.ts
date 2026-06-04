// src/hooks/useCurrentUser.ts
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface User {
  id: number;
  email?: string;
  full_name?: string;
  avatar_url?: string | null;
  // add other fields as needed
}

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get<User>("/users/me")
      .then(res => {
        setUser(res.data);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  return { user, loading };
}
