import { Link, useLocation } from "react-router-dom";

function Navbar() {

    const location = useLocation();

    const token = localStorage.getItem("token");

    const isAuthPage =
        location.pathname === "/login" ||
        location.pathname === "/signup";

    return (
        <nav>

            <h2>Solvify</h2>

            {token && !isAuthPage && (
                <div>

                    <Link to="/explore">
                        Explore
                    </Link>

                    {" | "}

                    <Link to="/create-problem">
                        Create Problem
                    </Link>

                    {" | "}

                    <Link to="/dashboard/asker">
                        Asker Dashboard
                    </Link>

                    {" | "}

                    <Link to="/dashboard/solver">
                        Solver Dashboard
                    </Link>

                    {" | "}

                    <Link to="/profile">
                        My Profile
                    </Link>

                </div>
            )}

        </nav>
    );
}

export default Navbar;