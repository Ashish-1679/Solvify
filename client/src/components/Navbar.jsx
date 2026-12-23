import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import BrandMark from "./BrandMark";

const pageLinks = [
    { to: "/explore", label: "Explore", end: true },
    { to: "/dashboard/asker", label: "Owner Dashboard" },
    { to: "/dashboard/solver", label: "Contributor Dashboard" },
    { to: "/profile", label: "Profile" }
];

function Navbar() {
    const location = useLocation();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const token = localStorage.getItem("token");

    const isAuthPage =
        location.pathname === "/login" ||
        location.pathname === "/signup";
    const showNavigation = Boolean(token) && !isAuthPage;

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");
        setMenuOpen(false);
        navigate("/login");
    };

    const linkClassName = ({ isActive }) =>
        `rounded-md px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            isActive
                ? "bg-background text-primary"
                : "text-secondary-text hover:bg-background hover:text-primary"
        }`;

    const createLinkClassName = ({ isActive }) =>
        `rounded-md px-3 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            isActive
                ? "bg-blue-700"
                : "bg-accent hover:bg-blue-700"
        }`;

    return (
        <header className="border-b border-border bg-surface">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <Link
                    className="flex shrink-0 items-center gap-2.5 rounded-md text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                    onClick={() => setMenuOpen(false)}
                    to={token ? "/explore" : "/login"}
                >
                    <BrandMark className="h-9 w-9 text-primary" />
                    <span className="text-lg font-semibold tracking-tight">
                        Solvify
                    </span>
                </Link>

                {showNavigation && (
                    <>
                        <nav
                            aria-label="Primary navigation"
                            className="hidden items-center gap-0.5 lg:flex"
                        >
                            {pageLinks.map((link) => (
                                <NavLink
                                    className={linkClassName}
                                    end={link.end}
                                    key={link.to}
                                    onClick={() => setMenuOpen(false)}
                                    to={link.to}
                                >
                                    {link.label}
                                </NavLink>
                            ))}
                            <NavLink
                                className={createLinkClassName}
                                onClick={() => setMenuOpen(false)}
                                to="/create-problem"
                            >
                                Create Problem
                            </NavLink>
                        </nav>

                        <button
                            className="hidden rounded-md px-3 py-2 text-sm font-medium text-secondary-text transition-colors hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:inline-flex"
                            onClick={handleLogout}
                            type="button"
                        >
                            Log out
                        </button>

                        <button
                            aria-controls="mobile-primary-navigation"
                            aria-expanded={menuOpen}
                            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
                            onClick={() => setMenuOpen((open) => !open)}
                            type="button"
                        >
                            {menuOpen ? (
                                <svg
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        d="m6 6 12 12M18 6 6 18"
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeWidth="1.8"
                                    />
                                </svg>
                            ) : (
                                <svg
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        d="M4 7h16M4 12h16M4 17h16"
                                        stroke="currentColor"
                                        strokeLinecap="round"
                                        strokeWidth="1.8"
                                    />
                                </svg>
                            )}
                        </button>
                    </>
                )}
            </div>

            {showNavigation && menuOpen && (
                <div
                    className="border-t border-border bg-surface px-4 py-3 sm:px-6 lg:hidden"
                    id="mobile-primary-navigation"
                >
                    <nav
                        aria-label="Mobile primary navigation"
                        className="mx-auto flex max-w-7xl flex-col gap-1"
                    >
                        {pageLinks.map((link) => (
                            <NavLink
                                className={({ isActive }) =>
                                    `rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                        isActive
                                            ? "bg-background text-primary"
                                            : "text-secondary-text hover:bg-background hover:text-primary"
                                    }`
                                }
                                end={link.end}
                                key={link.to}
                                onClick={() => setMenuOpen(false)}
                                to={link.to}
                            >
                                {link.label}
                            </NavLink>
                        ))}
                        <NavLink
                            className={({ isActive }) =>
                                `mt-1 rounded-md px-3 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                    isActive
                                        ? "bg-blue-700"
                                        : "bg-accent hover:bg-blue-700"
                                }`
                            }
                            onClick={() => setMenuOpen(false)}
                            to="/create-problem"
                        >
                            Create Problem
                        </NavLink>
                        <button
                            className="mt-1 rounded-md px-3 py-2.5 text-left text-sm font-medium text-secondary-text transition-colors hover:bg-background hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            onClick={handleLogout}
                            type="button"
                        >
                            Log out
                        </button>
                    </nav>
                </div>
            )}
        </header>
    );
}

export default Navbar;
