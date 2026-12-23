import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
    LoadingState,
    PageHeader
} from "../components/PagePrimitives";

const GitHubSetup = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const setupAction = searchParams.get("setup_action");
    const returnedFromSetup = ["install", "update"].includes(setupAction);
    const [destination] = useState(() =>
        sessionStorage.getItem("solvify:github-app-return-path") ===
        "/create-problem"
            ? "/create-problem"
            : "/explore"
    );

    useEffect(() => {
        sessionStorage.removeItem("solvify:github-app-return-path");
        navigate(destination, { replace: true });
    }, [destination, navigate]);

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <PageHeader
                description={
                    returnedFromSetup
                        ? destination === "/create-problem"
                            ? "Your GitHub App setup has returned to your problem draft. Installation and repository access will be refreshed."
                            : "Your GitHub App setup has returned to Solvify. GitHub account status will be refreshed."
                        : destination === "/create-problem"
                            ? "Returning to your saved problem draft."
                            : "Solvify is taking you back to your workspace."
                }
                eyebrow="GitHub integration"
                title={
                    returnedFromSetup
                        ? "Refreshing GitHub integration"
                        : destination === "/create-problem"
                            ? "Returning to Create Problem"
                            : "Returning to Explore"
                }
            />
            <section className="max-w-2xl rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-7">
                <LoadingState
                    label={
                        returnedFromSetup
                            ? "Refreshing installation and repository status…"
                            : destination === "/create-problem"
                                ? "Restoring your problem draft…"
                                : "Redirecting to Explore…"
                    }
                />
            </section>
        </main>
    );
};

export default GitHubSetup;