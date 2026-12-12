import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const GitHubSetup = () => {

    const navigate = useNavigate();

    useEffect(() => {
        navigate("/explore", { replace: true });
    }, [navigate]);

    return <p>Returning to Solvify...</p>;
};

export default GitHubSetup;