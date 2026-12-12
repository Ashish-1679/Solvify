import api from "../services/api";
import { useState, useEffect } from "react";

function CreateProblem() {

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState("");

    const [repositories, setRepositories] = useState([]);
    const [selectedRepo, setSelectedRepo] = useState("");
    const [repoLoading, setRepoLoading] = useState(true);
    const [repoError, setRepoError] = useState("");

    // Fetch accessible GitHub repositories
    useEffect(() => {
        const fetchRepositories = async () => {
            try {
                const response = await api.get(
                    "/api/github/repositories"
                );

                setRepositories(response.data.repositories);

            } catch (err) {
                setRepoError(
                    err.response?.data?.message ||
                    "Unable to fetch repositories"
                );
            } finally {
                setRepoLoading(false);
            }
        };

        fetchRepositories();
    }, []);

    // Create problem
    const handleSubmit = async (e) => {
        e.preventDefault();

        const repository = repositories.find(
            repo => String(repo.repositoryId) === selectedRepo
        );

        if (!repository) {
            alert("Please select a repository");
            return;
        }

        try {
            const response = await api.post("/problems", {
                title,
                description,
                tags,
                repositoryId: repository.repositoryId,
                installationId: repository.installationId
            });

            console.log(response.data);
            alert("Problem created successfully");

            setTitle("");
            setDescription("");
            setTags("");
            setSelectedRepo("");

        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to create problem"
            );
        }
    };

    return (
        <div>
            <h1>Create Problem</h1>

            <form onSubmit={handleSubmit}>

                <input
                    type="text"
                    placeholder="Enter Title"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                />

                <textarea
                    placeholder="Enter Description"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    required
                />

                <input
                    type="text"
                    placeholder="Enter Tags"
                    value={tags}
                    onChange={e => setTags(e.target.value)}
                />

                <div>
                    <label>Select GitHub Repository</label>

                    {repoLoading ? (
                        <p>Loading repositories...</p>
                    ) : (
                        <select
                            value={selectedRepo}
                            onChange={e => setSelectedRepo(e.target.value)}
                            required
                        >
                            <option value="">
                                Select a repository
                            </option>

                            {repositories.map(repo => (
                                <option
                                    key={repo.repositoryId}
                                    value={repo.repositoryId}
                                >
                                    {repo.fullName}
                                    {repo.private ? " (Private)" : " (Public)"}
                                </option>
                            ))}
                        </select>
                    )}

                    {repoError && <p>{repoError}</p>}

                    {!repoLoading &&
                        !repoError &&
                        repositories.length === 0 && (
                            <p>
                                Connect GitHub and install Solvify
                                on a repository first.
                            </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={repoLoading || !selectedRepo}
                >
                    Create Problem
                </button>

            </form>
        </div>
    );
}

export default CreateProblem;