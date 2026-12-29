import Navbar from "./components/Navbar";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Explore from "./pages/Explore";
import ProblemDetails from "./pages/ProblemDetails";
import ProtectedRoute from "./components/ProtectedRoute";
import CreateProblem from "./pages/CreateProblem";
import AskerDashboard from "./pages/AskerDashBoard";
import SolverDashBoard from "./pages/SolverDashBoard";
import Profile from "./pages/Profile";
import GitHubSetup from "./pages/GitHubSetup";
import FixRoom from "./pages/FixRoom";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";
function App() {

    return (
        <BrowserRouter>

            <Navbar />

            <Routes>
<Route
    path="/"
    element={<Navigate to="/explore" replace />}
/>
<Route
    path="*"
    element={<Navigate to="/" replace />}
/>
                <Route
                    path="/signup"
                    element={<Signup />}
                />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/explore"
                    element={
                        <ProtectedRoute>
                            <Explore />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/problems/:id"
                    element={
                        <ProtectedRoute>
                            <ProblemDetails />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/create-problem"
                    element={
                        <ProtectedRoute>
                            <CreateProblem />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/dashboard/asker"
                    element={
                        <ProtectedRoute>
                            <AskerDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/dashboard/solver"
                    element={
                        <ProtectedRoute>
                            <SolverDashBoard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/fix-room/:id"
                    element={
                        <ProtectedRoute>
                            <FixRoom />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/github/setup"
                    element={
                        <ProtectedRoute>
                            <GitHubSetup />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/profile/:userId"
                    element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    }
                />

            </Routes>

        </BrowserRouter>
    );
}

export default App;