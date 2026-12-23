import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import api from "../services/api";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem("token");

        if (token) {
            navigate("/explore");
        }
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            const response = await api.post("/login", {
                email,
                password
            });
            if (response.data?.success !== true) {
                setErrorMessage(response.data?.message || "Login failed.");
                return;
            }

            localStorage.setItem("token", response.data.token);
            localStorage.setItem("userId", response.data.userData.userId);
            navigate("/explore");
        } catch (err) {
            const message = err.response?.data?.message || err.message || "Unable to log in. Please try again.";
            setErrorMessage(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthLayout
            formDescription="Use your Solvify account to continue working with your developer community."
            formEyebrow="Welcome back"
            formTitle="Sign in to Solvify"
        >
            <form
                aria-busy={isSubmitting}
                className="space-y-5"
                onSubmit={handleSubmit}
            >
                <div>
                    <label
                        className="mb-2 block text-sm font-medium text-primary"
                        htmlFor="login-email"
                    >
                        Email address
                    </label>
                    <input
                        autoComplete="username"
                        className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                        id="login-email"
                        name="email"
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        type="text"
                        value={email}
                    />
                </div>

                <div>
                    <label
                        className="mb-2 block text-sm font-medium text-primary"
                        htmlFor="login-password"
                    >
                        Password
                    </label>
                    <input
                        autoComplete="current-password"
                        className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                        id="login-password"
                        name="password"
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        type="password"
                        value={password}
                    />
                </div>

                {errorMessage && (
                    <p
                        className="rounded-lg border border-error/20 bg-error/5 px-3.5 py-3 text-sm leading-5 text-error"
                        role="alert"
                    >
                        {errorMessage}
                    </p>
                )}

                <button
                    className="inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-70"
                    disabled={isSubmitting}
                    type="submit"
                >
                    {isSubmitting ? "Signing in..." : "Sign in"}
                </button>
            </form>

            <p className="mt-6 border-t border-border pt-5 text-center text-sm text-secondary-text">
                Don&apos;t have an account?{" "}
                <Link
                    className="font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    to="/signup"
                >
                    Create an account
                </Link>
            </p>
        </AuthLayout>
    );
}

export default Login;
