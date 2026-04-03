import React, { useContext } from "react";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../config/requestHandler";

const LogoutButton = () => {
    const { setUser, setIsAuthenticated } = useContext(AppContext);
    const navigate = useNavigate();

    const logoutHandler = async () => {
        try {
            await api.post(
                "users/logout",
                {
                    withCredentials: true,
                },
            );

            setUser(null);
            setIsAuthenticated(false);

            toast.success("Logged out successfully");

            navigate("/login");
        } catch (error) {
            console.log(error);
            toast.error("Logout failed");
        }
    };

    return (
        <button
            onClick={logoutHandler}
            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded"
        >
            Logout
        </button>
    );
};

export default LogoutButton;
