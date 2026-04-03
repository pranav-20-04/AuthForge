import React, { useState } from "react";
import api from "../config/requestHandler";
import { useContext } from "react";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const Verify = () => {
	const [otp, setOtp] = useState("");
	const [btnLoading, setBtnLoading] = useState(false);

	const { fetchUser } = useContext(AppContext);
	const navigate = useNavigate();

	const submitHandler = async (e) => {
		setBtnLoading(true);
		e.preventDefault();

		const email = localStorage.getItem("email");

		try {
			const { data } = await api.post(
				"/users/verifyotp",
				{ email, otp },
				{ withCredentials: true },
			);

			await fetchUser();

			toast.success(`Verification successful! ${data.message}`);
			toast.success(`Welcome to the dashboard! ${data.user?.username}`);
			navigate("/dashboard");
			localStorage.removeItem("email");
		} catch (error) {
			toast.error("Verification failed. Please try again.");
			console.log(
				`Error during OTP verification: ${error.response?.data?.message || error.message}`,
			);
		} finally {
			setBtnLoading(false);
		}
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-gray-100">
			<div className="bg-white p-8 rounded shadow-md w-full max-w-md">
				<h2 className="text-2xl font-bold mb-6 text-center">
					Verify Your Account
				</h2>
				<p className="mb-4 text-center">
					A verification code has been sent to your email. Please enter it below
					to verify your account.
				</p>
				<input
					type="text"
					placeholder="Enter verification code"
					className="w-full p-3 border border-gray-300 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
					value={otp}
					onChange={(e) => setOtp(e.target.value)}
				/>
				<button
					onClick={submitHandler}
					className="w-full bg-indigo-500 text-white py-3 rounded hover:bg-indigo-600 transition duration-200"
				>
					Verify
				</button>
			</div>
		</div>
	);
};

export default Verify;
