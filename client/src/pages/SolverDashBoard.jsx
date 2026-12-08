import api from "../services/api";
import { useNavigate } from "react-router-dom";
import { useState,useEffect } from "react";
function SolverDashBoard(){
        const navigate = useNavigate();
        const [solverHistory,setsolverHistory] = useState([]);
        const [ActiveSessions,setActiveSessions]  = useState([]);
        const [PendingRequests,setPendingRequests] = useState([]);
const fetchData = async ()=>{
         try { 
             const response = await api.get("workspace/solver");
        setPendingRequests(response.data.pending_requests);
    setActiveSessions(response.data.active_problems);     
    const history = await api.get("workspace/solver/history");
console.log(history.data);
console.log(response.data);      
setsolverHistory(history.data.resolved_problems); }
            catch(err){
                          console.log(err.message);
            }
        }
    useEffect(()=>{
        
        fetchData();
    }
    ,[]);
 
   return (
    <div>
        <h1>Solver Dashboard</h1>

        <h2>Pending Requests</h2>

        {PendingRequests.length === 0 ? (
            <p>No pending requests.</p>
        ) : (
            PendingRequests.map((problem) => (
                <div key={problem._id}>
                    <h3>{problem.title}</h3>
                    <p>{problem.description}</p>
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
                       <button onClick={() => navigate(`/fix-room/${problem._id}`)}>
    Open Fix Room
</button>
                </div>

            ))
        )}

        <h2>Solver History</h2>


        {solverHistory.length === 0 ? (
            <p>No resolved problems yet.</p>
        ) : (
            solverHistory.map((problem) => (
                <div key={problem._id}>
                    <h3>{problem.title}</h3>
                    <p>{problem.description}</p>
                </div>
            ))
        )}

    </div>
);
}
export default SolverDashBoard;