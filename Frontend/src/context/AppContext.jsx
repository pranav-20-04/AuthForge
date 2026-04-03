import { useState, useEffect, createContext } from "react";
import api from "../config/requestHandler";

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    async function fetchUser() {
        setLoading(true);

        try {
            const { data } = await api.get("/users/me");
            setUser(data.user);
            setIsAuthenticated(true);
            setLoading(false);
        } catch (error) {
            console.log(error);
            setUser(null);
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchUser();
    }, []);

    return (
        <AppContext.Provider
            value={{
                user,
                setUser,
                loading,
                isAuthenticated,
                setIsAuthenticated,
                fetchUser,
            }}
        >
            {children}
        </AppContext.Provider>
    );
};
