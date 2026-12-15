import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";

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
        return <p>Loading profile...</p>;
    }

    if (!profile) {
        return <p>{error || "Profile not found"}</p>;
    }

    return (
        <div>
            <h1>Developer Profile</h1>

            {error && <p>{error}</p>}

            <h2>{profile.username}</h2>

            <p>Reputation: {profile.reputation}</p>

            <p>
                Completed Collaborations:{" "}
                {profile.completedCollaborations || 0}
            </p>

            <p>
                GitHub:{" "}
                {profile.githubConnected &&
                profile.githubUsername ? (
                    <a
                        href={`https://github.com/${encodeURIComponent(
                            profile.githubUsername
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {profile.githubUsername}
                    </a>
                ) : (
                    "Not connected"
                )}
            </p>

            {editing && isOwnProfile ? (
                <form onSubmit={handleSave}>
                    <div>
                        <label>Bio</label>

                        <textarea
                            value={bio}
                            maxLength={300}
                            onChange={e => setBio(e.target.value)}
                        />
                    </div>

                    <div>
                        <label>Skills (comma separated)</label>

                        <input
                            type="text"
                            value={skills}
                            placeholder="React, Node.js, MongoDB"
                            onChange={e => setSkills(e.target.value)}
                        />
                    </div>

                    <button type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Save Profile"}
                    </button>

                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                            setBio(profile.bio || "");
                            setSkills(
                                (profile.skills || []).join(", ")
                            );
                            setEditing(false);
                            setError("");
                        }}
                    >
                        Cancel
                    </button>
                </form>
            ) : (
                <div>
                    <h3>About</h3>

                    <p>{profile.bio || "No bio added"}</p>

                    <h3>Skills</h3>

                    <p>
                        {profile.skills?.length
                            ? profile.skills.join(", ")
                            : "No skills added"}
                    </p>

                    {isOwnProfile && (
                        <button onClick={() => setEditing(true)}>
                            Edit Profile
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default Profile;