import { createContext, useState, useEffect, useContext } from "react";
import { postApi } from "../utils/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("hotel_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem("hotel_user");
      }
    }
    setLoading(false);
  }, []);

  const login = (email, password) => {
    // console.log(email, "email", password);
    return new Promise((resolve, reject) => {
      postApi(
        "/auth/login",
        { email, password },
        (response) => {
          // ✅ Success: Update state and localStorage
          const userData = response.data.data;
          // console.log(userData, "from context");
          setUser(userData);
          localStorage.setItem("hotel_user", JSON.stringify(userData));
          resolve(userData); // Let the component know it succeeded
        },
        (error) => {
          console.log(error, "errir");
          reject(error);
        },
      );
    });
  };

  const logout = () => {
    // Revoke the server-side session before clearing local state so a copied
    // token cannot keep working after the user signs out.
    postApi(
      "/auth/logout",
      {},
      () => {},
      () => {},
      () => {},
    );
    setUser(null);
    localStorage.removeItem("hotel_user");
    localStorage.removeItem("token");
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      return true;
    }
    const granted = user.effectivePermissions || user.permissions || [];
    if (granted.includes("*")) return true;
    return granted.includes(permission);
  };

  const hasAnyPermission = (permissions = []) =>
    permissions.some((permission) => hasPermission(permission));

  const isKitchenStaff = () => {
    if (!user) return false;
    const kitchenRoles = [
      "kitchen_manager",
      "head_chef",
      "sous_chef",
      "chef",
      "cook",
      "kitchen_assistant",
      "pastry_chef",
      "grill_chef",
      "kitchen_steward",
      "kitchen_supervisor",
    ];
    return kitchenRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        hasPermission,
        hasAnyPermission,
        isKitchenStaff,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
