import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import api from "../services/api";

function Signup() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [accountCreated, setAccountCreated] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            const response = await api.post("/signUp", {
                username,
                email,
                password
            });
            if (response.data?.success !== true) {
                setErrorMessage(response.data?.message || "Unable to create account.");
                return;
            }

            setAccountCreated(true);
        } catch (err) {
            const message = err.response?.data?.message || err.message || "Unable to create account. Please try again.";
            setErrorMessage(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthLayout
            formDescription="Create an account to find collaborators and work through engineering challenges together."
            formEyebrow="Get started"
            formTitle="Create your account"
        >
            {accountCreated ? (
                <div
                    className="rounded-xl border border-success/25 bg-success/5 p-5 text-center"
                    role="status"
                >
                    <svg
                        aria-hidden="true"
                        className="mx-auto h-12 w-12 text-success"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="1.8"
                        />
                        <path
                            d="m8 12.5 2.5 2.5L16.5 9"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                        />
                    </svg>
                    <h2 className="mt-4 text-lg font-semibold text-primary">
                        Account created successfully!
                    </h2>
                    <button
                        className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        onClick={() => navigate("/login")}
                        type="button"
                    >
                        Continue to Sign In
                    </button>
                </div>
            ) : (
                <>
                    <form
                        aria-busy={isSubmitting}
                        className="space-y-5"
                        onSubmit={handleSubmit}
                    >
                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="signup-username"
                            >
                                Username
                            </label>
                            <input
                                autoComplete="username"
                                className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                                id="signup-username"
                                name="username"
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Choose a username"
                                type="text"
                                value={username}
                            />
                        </div>

                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="signup-email"
                            >
                                Email address
                            </label>
                            <input
                                autoComplete="email"
                                className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                                id="signup-email"
                                name="email"
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                type="email"
                                value={email}
                            />
                        </div>

                        <div>
                            <label
                                className="mb-2 block text-sm font-medium text-primary"
                                htmlFor="signup-password"
                            >
                                Password
                            </label>
                            <input
                                autoComplete="new-password"
                                className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm transition placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                                id="signup-password"
                                name="password"
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Create a password"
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
                            {isSubmitting ? "Creating account..." : "Create account"}
                        </button>
                    </form>

                    <p className="mt-6 border-t border-border pt-5 text-center text-sm text-secondary-text">
                        Already have an account?{" "}
                        <Link
                            className="font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            to="/login"
                        >
                            Sign in
                        </Link>
                    </p>
                </>
            )}
        </AuthLayout>
    );
}

export default Signup;
