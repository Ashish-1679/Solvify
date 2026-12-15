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
            const response = await api.get("/workspace/asker");

            setMyOpenProblems(response.data.open_problems);
            setResolvedProblems(response.data.resolved_problems);
            setActiveSessions(response.data.active_problems);

            const requestsResponse = await api.get(
                "/requests/received"
            );

            setReceivedRequests(requestsResponse.data.Requests);

        } catch (err) {
            console.log(err.response?.data || err.message);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDelete = async (id) => {
        try {
            await api.delete(`/problems/${id}`);
            await fetchData();

        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const handleAccept = async (problemId, solverId) => {
        try {
            await api.post(
                `/requests/accept/${problemId}`,
                { solverId }
            );

            await fetchData();

        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    const handleReject = async (problemId, solverId) => {
        try {
            await api.post(
                `/requests/reject/${problemId}`,
                { solverId }
            );

            await fetchData();

        } catch (err) {
            alert(err.response?.data?.message || err.message);
        }
    };

    return (
        <div>
            <h1>Asker Dashboard</h1>

            <h2>My Open Problems</h2>

            {MyOpenProblems.length === 0 ? (
                <p>No open problems found.</p>
            ) : (
                MyOpenProblems.map(problem => (
                    <div key={problem._id}>
                        <h3>{problem.title}</h3>
                        <p>{problem.description}</p>
                        <p>Status: {problem.status}</p>

                        <p>
                            Repository:{" "}
                            {problem.githubRepository?.fullName}
                        </p>

                        <button onClick={() =>
                            handleDelete(problem._id)
                        }>
                            Delete Problem
                        </button>
                    </div>
                ))
            )}

            <h2>Received Requests</h2>

            {ReceivedRequests.length === 0 ? (
                <p>No received requests.</p>
            ) : (
                ReceivedRequests.map(request => (
                    <div key={request.problem._id}>

                        <h3>{request.problem.title}</h3>

                        {request.requestingUsers.map(user => (
                            <div key={user._id}>

                                <p>Username: {user.username}</p>

                                <p>
                                    GitHub:{" "}
                                    {user.githubUsername ||
                                        "Not connected"}
                                </p>

                                <p>
                                    Reputation: {user.reputation}
                                </p>

                                {/* View Developer Profile */}

                                <button onClick={() =>
                                    navigate(`/profile/${user._id}`)
                                }>
                                    View Profile
                                </button>

                                <button onClick={() =>
                                    handleAccept(
                                        request.problem._id,
                                        user._id
                                    )
                                }>
                                    Accept
                                </button>

                                <button onClick={() =>
                                    handleReject(
                                        request.problem._id,
                                        user._id
                                    )
                                }>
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

            <h2>Completed Problems</h2>

            {ResolvedProblems.length === 0 ? (
                <p>No completed problems.</p>
            ) : (
                ResolvedProblems.map(problem => (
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

export default AskerDashBoard;