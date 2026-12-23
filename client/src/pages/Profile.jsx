import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";
import ReputationBadge from "../components/ReputationBadge";
import { getReputationBadge } from "../utils/reputation";
import {
    EmptyState,
    ErrorMessage,
    LoadingState,
    TagList
} from "../components/PagePrimitives";

function getInitials(username) {
    const parts = (username || "").trim().split(/\s+/).filter(Boolean);

    if (parts.length > 1) {
        return parts
            .slice(0, 2)
            .map(part => part[0])
            .join("")
            .toUpperCase();
    }

    return parts[0]?.slice(0, 2).toUpperCase() || "?";
}

const Profile = () => {
    const { userId } = useParams();

    const currentUserId = localStorage.getItem("userId");

    const isOwnProfile =
        !userId || userId === currentUserId;

    const [profile, setProfile] = useState(null);
    const [bio, setBio] = useState("");
    const [skills, setSkills] = useState("");
    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchProfile = async () => {
            try {
                setLoading(true);
                setError("");
                setEditing(false);
                setProfile(null);

                const endpoint = isOwnProfile
                    ? "/profile/me"
                    : `/profile/${userId}`;

                const response = await api.get(endpoint);

                if (cancelled) return;

                const data = response.data.profile;

                setProfile(data);
                setBio(data.bio || "");
                setSkills((data.skills || []).join(", "));

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to fetch profile"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchProfile();

        return () => {
            cancelled = true;
        };

    }, [userId, isOwnProfile]);

    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");

            const skillsArray = skills
                .split(",")
                .map(skill => skill.trim())
                .filter(Boolean);

            const response = await api.patch("/profile/me", {
                bio,
                skills: skillsArray
            });

            setProfile(previous => ({
                ...previous,
                ...response.data.profile
            }));

            setBio(response.data.profile.bio || "");

            setSkills(
                (response.data.profile.skills || []).join(", ")
            );

            setEditing(false);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update profile"
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                <LoadingState label="Loading developer profile…" />
            </main>
        );
    }

    if (!profile) {
        return (
            <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                {error ? (
                    <ErrorMessage>{error}</ErrorMessage>
                ) : (
                    <EmptyState
                        description="This developer profile could not be found."
                        title="Profile not found"
                    />
                )}
            </main>
        );
    }

    const githubProfileUrl = profile.githubConnected &&
        profile.githubUsername
        ? `https://github.com/${encodeURIComponent(profile.githubUsername)}`
        : null;
    const reputationBadge = getReputationBadge(profile.reputation);

    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
            <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <div
                        aria-label={`${profile.username} initials`}
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/5 text-xl font-semibold tracking-wide text-accent sm:h-20 sm:w-20 sm:text-2xl"
                        role="img"
                    >
                        {getInitials(profile.username)}
                    </div>
                    <div className="min-w-0">
                        <p className="mb-1 text-sm font-semibold text-accent">
                            Developer profile
                        </p>
                        <h1 className="break-words text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
                            {profile.username}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-secondary-text">
                            {isOwnProfile
                                ? "Your Solvify profile and collaboration history."
                                : "Developer profile on Solvify."}
                        </p>
                    </div>
                </div>

                {isOwnProfile && !editing && (
                    <button
                        className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        onClick={() => setEditing(true)}
                        type="button"
                    >
                        Edit profile
                    </button>
                )}
            </div>

            {error && (
                <div className="mb-5">
                    <ErrorMessage>{error}</ErrorMessage>
                </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)] lg:gap-8">
                <section className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-7">
                    {editing && isOwnProfile ? (
                        <form className="space-y-5" onSubmit={handleSave}>
                            <div>
                                <h2 className="text-lg font-semibold text-primary">
                                    Edit your profile
                                </h2>
                                <p className="mt-1 text-sm leading-6 text-secondary-text">
                                    Help collaborators understand your interests and experience.
                                </p>
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-sm font-medium text-primary"
                                    htmlFor="profile-bio"
                                >
                                    Bio
                                </label>
                                <textarea
                                    className="min-h-36 w-full resize-y rounded-lg border border-border bg-surface px-3.5 py-3 text-sm leading-6 text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                                    id="profile-bio"
                                    maxLength={300}
                                    onChange={e => setBio(e.target.value)}
                                    value={bio}
                                />
                            </div>

                            <div>
                                <label
                                    className="mb-2 block text-sm font-medium text-primary"
                                    htmlFor="profile-skills"
                                >
                                    Skills (comma separated)
                                </label>
                                <input
                                    className="w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-primary shadow-sm placeholder:text-secondary-text focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10"
                                    id="profile-skills"
                                    onChange={e => setSkills(e.target.value)}
                                    placeholder="React, Node.js, MongoDB"
                                    type="text"
                                    value={skills}
                                />
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                                <button
                                    className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
                                    disabled={saving}
                                    type="submit"
                                >
                                    {saving ? "Saving..." : "Save Profile"}
                                </button>
                                <button
                                    className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
                                    disabled={saving}
                                    onClick={() => {
                                        setBio(profile.bio || "");
                                        setSkills(
                                            (profile.skills || []).join(", ")
                                        );
                                        setEditing(false);
                                        setError("");
                                    }}
                                    type="button"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-7">
                            <section aria-labelledby="profile-about-title">
                                <h2
                                    className="text-lg font-semibold text-primary"
                                    id="profile-about-title"
                                >
                                    About
                                </h2>
                                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-secondary-text">
                                    {profile.bio || "No bio added"}
                                </p>
                            </section>

                            <section
                                aria-labelledby="profile-skills-title"
                                className="border-t border-border pt-6"
                            >
                                <h2
                                    className="mb-3 text-lg font-semibold text-primary"
                                    id="profile-skills-title"
                                >
                                    Skills
                                </h2>
                                <TagList
                                    emptyLabel="No skills added"
                                    tags={profile.skills}
                                />
                            </section>
                        </div>
                    )}
                </section>

                <aside className="space-y-5">
                    <section
                        aria-labelledby="developer-reputation-title"
                        className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6"
                    >
                        <h2
                            className="text-lg font-semibold text-primary"
                            id="developer-reputation-title"
                        >
                            Developer Reputation
                        </h2>
                        <div className="mt-4 flex flex-wrap items-end gap-3">
                            <p className="text-4xl font-semibold tracking-tight text-primary">
                                {profile.reputation ?? "—"}
                            </p>
                            <ReputationBadge reputation={profile.reputation} />
                        </div>
                        <p className="mt-3 text-sm leading-6 text-secondary-text">
                            {isOwnProfile
                                ? "Your reputation reflects your successful contributions to other developers' projects on Solvify."
                                : `${profile.username}'s reputation reflects successful contributions to other developers' projects on Solvify.`}
                        </p>
                        <div className="mt-4 border-t border-border pt-4">
                            <p className="font-semibold text-primary">
                                +1 reputation point per successful collaboration
                            </p>
                            <p className="mt-1 text-sm leading-6 text-secondary-text">
                                Earn one reputation point when your submitted pull request is successfully merged and verified by Solvify.
                            </p>
                        </div>
                        {reputationBadge ? (
                            <div className="mt-4 rounded-lg border border-border bg-background p-4">
                                <p className="text-sm leading-6 text-secondary-text">
                                    {reputationBadge.description}
                                </p>
                                {reputationBadge.nextTier ? (
                                    <div className="mt-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                            <p className="font-medium text-primary">
                                                Progress to {reputationBadge.nextTier}
                                            </p>
                                            <p className="text-secondary-text">
                                                {reputationBadge.pointsRemaining} more{" "}
                                                {reputationBadge.pointsRemaining === 1
                                                    ? "point"
                                                    : "points"}
                                            </p>
                                        </div>
                                        <div
                                            aria-label={`Progress to ${reputationBadge.nextTier}`}
                                            aria-valuemax="100"
                                            aria-valuemin="0"
                                            aria-valuenow={reputationBadge.progress}
                                            className="mt-2 h-2 overflow-hidden rounded-full bg-border"
                                            role="progressbar"
                                        >
                                            <div
                                                className="h-full rounded-full bg-accent transition-[width]"
                                                style={{
                                                    width: `${reputationBadge.progress}%`
                                                }}
                                            />
                                        </div>
                                        <p className="mt-2 text-sm leading-6 text-secondary-text">
                                            {reputationBadge.pointsRemaining} more{" "}
                                            {reputationBadge.pointsRemaining === 1
                                                ? "point"
                                                : "points"}{" "}
                                            to become a {reputationBadge.nextTier}.
                                        </p>
                                        {profile.reputation === 0 && (
                                            <p className="mt-2 text-sm leading-6 text-secondary-text">
                                                {isOwnProfile
                                                    ? "Solve your first problem to start building your reputation."
                                                    : `${profile.username} can solve a first problem to start building their reputation.`}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <p className="mt-3 text-sm font-medium leading-6 text-primary">
                                        {isOwnProfile
                                            ? "You've reached the highest achievement tier."
                                            : `${profile.username} has reached the highest achievement tier.`}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p className="mt-4 text-sm leading-6 text-secondary-text">
                                Your reputation score is currently unavailable.
                            </p>
                        )}
                    </section>

                    <section
                        aria-labelledby="completed-collaborations-title"
                        className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6"
                    >
                        <h2
                            className="text-sm font-medium leading-5 text-secondary-text"
                            id="completed-collaborations-title"
                        >
                            Completed collaborations
                        </h2>
                        <p className="mt-3 text-3xl font-semibold tracking-tight text-primary">
                            {profile.completedCollaborations || 0}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-secondary-text">
                            This count tracks completed collaborations; reputation is awarded when a pull request is merged and verified.
                        </p>
                    </section>

                    <section className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
                        <h2 className="text-base font-semibold text-primary">
                            GitHub account
                        </h2>
                        {githubProfileUrl ? (
                            <div className="mt-3">
                                <p className="mb-2 inline-flex items-center gap-2 rounded-md border border-success/25 bg-success/10 px-2.5 py-1 text-xs font-semibold text-primary">
                                    <span
                                        aria-hidden="true"
                                        className="h-2 w-2 rounded-full bg-success"
                                    />
                                    Connected
                                </p>
                                <a
                                    className="block break-all text-sm font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                                    href={githubProfileUrl}
                                    rel="noopener noreferrer"
                                    target="_blank"
                                >
                                    {profile.githubUsername}
                                </a>
                            </div>
                        ) : (
                            <p className="mt-3 text-sm text-secondary-text">
                                Not connected
                            </p>
                        )}
                    </section>
                </aside>
            </div>
        </main>
    );
};

export default Profile;