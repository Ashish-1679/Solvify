import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

function SolverDashBoard() {

    const navigate = useNavigate();

    const [solverHistory, setsolverHistory] = useState([]);
    const [ActiveSessions, setActiveSessions] = useState([]);
    const [PendingRequests, setPendingRequests] = useState([]);

    const fetchData = async () => {
        try {
            const response = await api.get("/workspace/solver");

            setPendingRequests(response.data.pending_requests);
            setActiveSessions(response.data.active_problems);

            const history = await api.get("/workspace/solver/history");

            setsolverHistory(history.data.resolved_problems);

        } catch (err) {
            console.log(err.response?.data || err.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    return (
        <div>
            <h1>Solver Dashboard</h1>

            <h2>Pending Requests</h2>

            {PendingRequests.length === 0 ? (
                <p>No pending requests.</p>
            ) : (
                PendingRequests.map(problem => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>
                        <p>Waiting for acceptance</p>
                    </div>
                ))
            )}

            <h2>Active Sessions</h2>

            {ActiveSessions.length === 0 ? (
                <p>No active sessions.</p>
            ) : (
                ActiveSessions.map(problem => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>
                        <p>Status: {problem.status}</p>

                        <button onClick={() =>
                            navigate(`/fix-room/${problem._id}`)
                        }>
                            Open Fix Room
                        </button>
                    </div>
                ))
            )}

            <h2>Solver History</h2>

            {solverHistory.length === 0 ? (
                <p>No completed problems yet.</p>
            ) : (
                solverHistory.map(problem => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>
                        <p>Status: {problem.status}</p>

                        <button onClick={() =>
                            navigate(`/fix-room/${problem._id}`)
                        }>
                            View Fix Room
                        </button>
                    </div>
                ))
            )}
        </div>
    );
}

export default SolverDashBoard;