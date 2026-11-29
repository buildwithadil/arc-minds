"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api, Officer } from "./api";

interface AuthContextType {
  officer: Officer | null;
  loading: boolean;
  setOfficer: (officer: Officer | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  officer: null, loading: true, setOfficer: () => {}, logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [officer, setOfficer] = useState<Officer | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    api.auth.me()
      .then(data => setOfficer(data.officer))
      .catch(() => {
        setOfficer(null);
        const isPublic = pathname === "/" || pathname?.startsWith("/login");
        if (!isPublic) router.replace("/login");
      })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = async () => {
    await api.auth.logout().catch(() => {});
    setOfficer(null);
    router.replace("/login");
  };

  return (
    <AuthContext.Provider value={{ officer, loading, setOfficer, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
