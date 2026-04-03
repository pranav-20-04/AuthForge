import React from "react";
import LogoutButton from "../components/LogouButton";

const Dashboard = () => {
    return (
        <div>
            <h1 className="text-2xl font-bold mb-4">Welcome to the Dashboard</h1>
            <p className="leading-relaxed mt-4">
                This is a protected route. Only authenticated users can access this
                page.
            </p>

            <LogoutButton />
        </div>
    );
};

export default Dashboard;
