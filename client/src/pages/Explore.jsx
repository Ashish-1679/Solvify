import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Explore() {

    const navigate = useNavigate();

    const [problemdata, setProblemData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [tag, setTag] = useState("");

    const [githubStatus, setGithubStatus] = useState(null);
    const [repositories, setRepositories] = useState([]);
    const [repoLoading, setRepoLoading] = useState(false);

    // Fetch open problems with optional filters
    const fetchData = async (
        searchValue = "",
        tagValue = ""
    ) => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/problems/open", {
                params: {
                    search: searchValue.trim(),
                    tag: tagValue.trim()
                }
            });

            setProblemData(response.data.problems);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to fetch problems"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Search problems
    const handleSearch = (e) => {
        e.preventDefault();

        fetchData(search, tag);
    };

    // Clear filters
    const handleClearFilters = () => {
        setSearch("");
        setTag("");

        fetchData();
    };

    // Fetch GitHub connection status
    useEffect(() => {
        const fetchGitHubStatus = async () => {
            try {
                const response = await api.get(
                    "/github/status"
                );

                setGithubStatus(response.data);

            } catch (error) {
                console.error(error);
            }
        };

        fetchGitHubStatus();
    }, []);

    // Connect GitHub account
    const handleConnectGitHub = async () => {
        try {
            const response = await api.get(
                "/github/connect"
            );

            window.location.href = response.data.githubUrl;

        } catch (error) {
            console.error("GitHub connection failed:", error);
        }
    };

    // Install Solvify GitHub App
    const handleInstall = async () => {
        try {
            const response = await api.get(
                "/github/install"
            );

            window.location.href =
                response.data.installationUrl;

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to install GitHub App"
            );
        }
    };

    // Fetch accessible repositories
    const fetchRepositories = async () => {
        try {
            setRepoLoading(true);

            const response = await api.get(
                "/github/repositories"
            );

            setRepositories(response.data.repositories);

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to fetch repositories"
            );
        } finally {
            setRepoLoading(false);
        }
    };

    // Fetch repositories after GitHub connection
    useEffect(() => {
        if (githubStatus?.githubConnected) {
            fetchRepositories();
        }
    }, [githubStatus?.githubConnected]);

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");

        navigate("/login");
    };

    return (
        <div>
            <h1>Welcome to Solvify!</h1>

            {/* GitHub Integration */}

            <div>
                <h2>GitHub Connection</h2>

                {githubStatus && (
                    githubStatus.githubConnected ? (
                        <div>
                            <p>
                                Connected to GitHub:
                                {" "}{githubStatus.githubUsername}
                            </p>

                            <button onClick={handleInstall}>
                                Install Solvify GitHub App
                            </button>

                            <h3>Accessible Repositories</h3>

                            <button
                                onClick={fetchRepositories}
                                disabled={repoLoading}
                            >
                                Refresh Repositories
                            </button>

                            {repoLoading ? (
                                <p>Loading repositories...</p>
                            ) : repositories.length === 0 ? (
                                <p>No eligible repositories found.</p>
                            ) : (
                                <ul>
                                    {repositories.map(repo => (
                                        <li key={repo.repositoryId}>
                                            {repo.fullName}
                                            {" - "}
                                            {repo.private
                                                ? "Private"
                                                : "Public"}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ) : (
                        <button onClick={handleConnectGitHub}>
                            Connect GitHub
                        </button>
                    )
                )}
            </div>

            {/* Explore Problems */}

            <div>
                <h1>Explore Problems</h1>

                {/* Search and Filtering */}

                <form onSubmit={handleSearch}>

                    <input
                        type="text"
                        placeholder="Search problems..."
                        value={search}
                        maxLength={100}
                        onChange={e => setSearch(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="Filter by tag..."
                        value={tag}
                        maxLength={30}
                        onChange={e => setTag(e.target.value)}
                    />

                    <button type="submit" disabled={loading}>
                        Search
                    </button>

                    <button
                        type="button"
                        onClick={handleClearFilters}
                        disabled={loading}
                    >
                        Clear Filters
                    </button>

                </form>

                {loading ? (
                    <p>Loading problems...</p>
                ) : error ? (
                    <p>{error}</p>
                ) : problemdata.length === 0 ? (
                    <p>No matching problems found.</p>
                ) : (
                    problemdata.map(problem => (
                        <div key={problem._id}>

                            <h2>{problem.title}</h2>

                            <p>{problem.description}</p>

                            <p>
                                Tags:{" "}
                                {problem.tags?.length
                                    ? problem.tags.join(", ")
                                    : "No tags"}
                            </p>

                            <button onClick={() =>
                                navigate(`/problems/${problem._id}`)
                            }>
                                View Details
                            </button>

                        </div>
                    ))
                )}
            </div>

            <button onClick={handleLogout}>
                Logout
            </button>
        </div>
    );
}

export default Explore;