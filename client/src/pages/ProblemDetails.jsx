import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { STATUS, ACTIVE_STATUSES } from "../constants/problemStatus";
import api from "../services/api";

function ProblemDetails() {

    const [problem, setProblem] = useState(null);
    const [isPending, setIsPending] = useState(false);
    const [isRejected, setIsRejected] = useState(false);
    const [requesting, setRequesting] = useState(false);
    const [error, setError] = useState("");

    const { id } = useParams();
    const navigate = useNavigate();

    const currentUserId = localStorage.getItem("userId");

    const handleRequest = async () => {
        try {
            setRequesting(true);
            setError("");

            await api.post(`/requests/send/${id}`);

            setIsPending(true);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to send request"
            );
        } finally {
            setRequesting(false);
        }
    };

    useEffect(() => {

        setProblem(null);
        setIsPending(false);
        setIsRejected(false);
        setError("");

        let cancelled = false;

        const fetchData = async () => {
            try {
                const response = await api.get(`/problems/${id}`);

                if (cancelled) return;

                setProblem(response.data.problem);
                setIsPending(response.data.problem.isPending);
                setIsRejected(response.data.problem.isRejected);

            } catch (err) {
                if (!cancelled) {
                    setError(err.response?.data?.message || err.message);
                }
            }
        };

        fetchData();

        return () => {
            cancelled = true;
        };

    }, [id]);

    if (!problem) {
        return <p>{error || "Loading problem..."}</p>;
    }

    const isAsker = String(problem.askerId) === currentUserId;

    const isHelper = String(problem.helperId) === currentUserId;

    const canOpenFixRoom =
        (isAsker || isHelper) &&
        (
            ACTIVE_STATUSES.includes(problem.status) ||
            problem.status === STATUS.COMPLETED
        );

    return (
        <div>
            <h1>{problem.title}</h1>

            <p>{problem.description}</p>

            <p>Status: {problem.status}</p>

            <h3>Tags:</h3>

            <p>{JSON.stringify(problem.tags)}</p>

            {error && <p>{error}</p>}

            {!isAsker && problem.status === STATUS.OPEN && (
                <button
                    onClick={handleRequest}
                    disabled={isPending || isRejected || requesting}
                >
                    {isRejected
                        ? "Request Rejected"
                        : isPending
                            ? "Pending"
                            : requesting
                                ? "Sending..."
                                : "Request to Solve"}
                </button>
            )}

            {ACTIVE_STATUSES.includes(problem.status) && (
                <p>A solver has been accepted.</p>
            )}

            {problem.status === STATUS.COMPLETED && (
                <p>This problem has been completed.</p>
            )}

            {canOpenFixRoom && (
                <button onClick={() =>
                    navigate(`/fix-room/${problem._id}`)
                }>
                    Open Fix Room
                </button>
            )}
        </div>
    );
}

export default ProblemDetails;