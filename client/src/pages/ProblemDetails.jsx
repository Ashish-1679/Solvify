
import {useState,useEffect} from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";

function ProblemDetails (){
    const [problem, setProblem] = useState(null);
    const {id} = useParams();
    const currentUserId = localStorage.getItem("userId");

const [isPending, setIsPending] = useState(false);
    const handleRequest = async () => {

    try{
 const respnse  = await api.post(`/requests/send/${id}`);
 console.log(respnse.data);
 setIsPending(true);
    }
    catch(err){
        console.log(err.response?.data||err.message);
    }
}
   useEffect(() => {
    const fetchData = async () => {
    try {
        const response = await api.get(`/problems/${id}`);

setProblem(response.data.problem);


const alreadyRequested = response.data.problem.pendingRequests.some(
    (user) => user === currentUserId
);

setIsPending(alreadyRequested);
    }
    catch(err) {
        console.log(err.response?.data || err.message);
    }
 
};

   fetchData();}, [id]);
    return (
    <div>
        {problem && (
            <div>
                <h1>{problem.title}</h1>
                <p>{problem.description}</p>
                <p>Status: {problem.status}</p>
               <h3>Tags:</h3>
<p>{JSON.stringify(problem.tags)}</p>
              {problem.askerId.toString() !== currentUserId && (
    <>
        {problem.status === "OPEN" && (
            <button onClick={handleRequest} disabled={isPending}>
                {isPending ? "Pending" : "Request to Solve"}
            </button>
        )}

        {problem.status === "IN_PROGRESS" && (
            <p>In Progress - A solver has been accepted.</p>
        )}
        {problem.status === "RESOLVED" && (
            <p>Resolved - This problem has been completed.</p>
        )}
    </>
)}
            </div>
        )}
    </div>
); 

}

export default ProblemDetails;