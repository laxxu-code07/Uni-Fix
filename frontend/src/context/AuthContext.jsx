import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getCurrentUser, logoutAccount } from "../api/authApi.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const authRevision = useRef(0);

  const setUser = useCallback((nextUser) => {
    authRevision.current += 1;
    setUserState(nextUser);
  }, []);

  useEffect(() => {
    let mounted = true;
    const revisionAtRequest = authRevision.current;
    getCurrentUser()
      .then(({ user: currentUser }) => {
        if (mounted && authRevision.current === revisionAtRequest) setUser(currentUser);
      })
      .catch(() => {
        if (mounted && authRevision.current === revisionAtRequest) setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  async function signOut() {
    try {
      await logoutAccount();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
