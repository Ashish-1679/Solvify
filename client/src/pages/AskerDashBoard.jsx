
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

function AskerDashBoard() {
    const [MyOpenProblems, setMyOpenProblems] = useState([]);
    const [ResolvedProblems, setResolvedProblems] = useState([]);
    const [ActiveSessions, setActiveSessions] = useState([]);
    const [ReceivedRequests, setReceivedRequests] = useState([]);

    const navigate = useNavigate();

    const fetchData = async () => {
        try {
            const response = await api.get("workspace/asker");

            setMyOpenProblems(response.data.open_problems);
            setResolvedProblems(response.data.resolved_problems);
            setActiveSessions(response.data.active_problems);

            const requestsResponse = await api.get("/requests/received");
            setReceivedRequests(requestsResponse.data.Requests);

            console.log(response.data);
            console.log(requestsResponse.data);
        }
        catch (err) {
            console.log(err.response?.data || err.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDelete = async (id) => {
        try {
            const response = await api.delete(`/problems/${id}`);
            console.log(response.data);
            await fetchData();
        }
        catch (err) {
            console.log(err.message);
        }
    };

    const handleReopen = async (id) => {
        try {
            const response = await api.patch(`/problems/${id}/reopen`);
            console.log(response.data);
            await fetchData();
        }
        catch (err) {
            console.log(err.message);
        }
    };

    const handleAccept = async (problemId, solverId) => {
        try {
            const response = await api.post(
                `/requests/accept/${problemId}`,
                { solverId }
            );

            console.log(response.data);
            await fetchData();
        }
        catch (err) {
            console.log(err.response?.data || err.message);
        }
    };

    const handleReject = async (problemId, solverId) => {
        try {
            const response = await api.post(
                `/requests/reject/${problemId}`,
                { solverId }
            );

            console.log(response.data);
            await fetchData();
        }
        catch (err) {
            console.log(err.response?.data || err.message);
        }
    };

    return (
        <div>
            <h1>Asker Dashboard</h1>

            <h2>My Open Problems</h2>

            {MyOpenProblems.length === 0 ? (
                <p>No open problems found.</p>
            ) : (
                MyOpenProblems.map((problem) => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>

                        <button onClick={() => handleDelete(problem._id)}>
                            Delete Problem
                        </button>
                    </div>
                ))
            )}

            <h2>Received Requests</h2>

            {ReceivedRequests.length === 0 ? (
                <p>No received requests.</p>
            ) : (
                ReceivedRequests.map((request) => (
                    <div key={request.problem._id}>
                        <h3>{request.problem.title}</h3>

                        {request.requestingUsers.map((user) => (
                            <div key={user._id}>
                                <p>Username: {user.username}</p>

                                <button
                                    onClick={() =>
                                        handleAccept(
                                            request.problem._id,
                                            user._id
                                        )
                                    }
                                >
                                    Accept
                                </button>

                                <button
                                    onClick={() =>
                                        handleReject(
                                            request.problem._id,
                                            user._id
                                        )
                                    }
                                >
                                    Reject
                                </button>
                            </div>
                        ))}
                    </div>
                ))
            )}

            <h2>Active Sessions</h2>

            {ActiveSessions.length === 0 ? (
                <p>No active sessions.</p>
            ) : (
                ActiveSessions.map((problem) => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>

                        <button onClick={() => handleReopen(problem._id)}>
                            Reopen Problem
                        </button>

                        <button onClick={() => navigate(`/fix-room/${problem._id}`)}>
                            Open Fix Room
                        </button>
                    </div>
                ))
            )}

            <h2>Resolved Problems</h2>

            {ResolvedProblems.length === 0 ? (
                <p>No resolved problems.</p>
            ) : (
                ResolvedProblems.map((problem) => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>
                    </div>
                ))
            )}
        </div>
    );
}

export default AskerDashBoard;
