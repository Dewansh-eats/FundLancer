// src/hooks/useAuth.ts
// Check if the user is authenticated by checking for a token in localStorage
import { useEffect, useState } from "react";

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // check if the user is authenticated by checking for a token in localStorage
    const token = localStorage.getItem("access_token");
    setIsAuthenticated(!!token);
  }, []);

  return { isAuthenticated };
}
