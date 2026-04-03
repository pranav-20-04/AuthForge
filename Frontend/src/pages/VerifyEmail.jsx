import { useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import api from "../config/requestHandler";
import { toast } from "react-toastify";

import React from 'react'

const VerifyEmail = () => {

    const { token } = useParams();
    const navigate = useNavigate()

    useEffect(() => {
        const verify = async () => {

            try {

                const { data } = await api.get(`/users/verify-email/${token}`)
                toast.success(data.message)
                navigate('/login')

            } catch (error) {
                toast.error(
                    error.response?.data?.message || "Verification failed"
                );

                console.log(error);

            }
        }
        verify()
    }, [token])


    return (
        <h1>Verifying Your Email ..........</h1>
    )
};

export default VerifyEmail