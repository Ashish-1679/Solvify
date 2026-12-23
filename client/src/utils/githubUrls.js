const validGitHubName = /^[A-Za-z0-9_.-]+$/;

function getRepositoryPath(repository) {
    if (
        !repository ||
        typeof repository.owner !== "string" ||
        typeof repository.name !== "string" ||
        !validGitHubName.test(repository.owner) ||
        !validGitHubName.test(repository.name)
    ) {
        return null;
    }

    return `/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}`;
}

export function getGitHubRepositorySettingsUrl(repository, section) {
    const repositoryPath = getRepositoryPath(repository);
    if (!repositoryPath || !["branches", "access"].includes(section)) {
        return null;
    }

    return `https://github.com${repositoryPath}/settings/${section}`;
}

export function getValidatedGitHubInvitationUrl(
    invitationUrl,
    repository,
    invitationId
) {
    const repositoryPath = getRepositoryPath(repository);

    if (
        !repositoryPath ||
        typeof invitationUrl !== "string" ||
        !/^\d+$/.test(String(invitationId))
    ) {
        return null;
    }

    try {
        const url = new URL(invitationUrl);
        const expectedPath =
            `${repositoryPath}/invitations/${invitationId}`;

        if (
            url.protocol !== "https:" ||
            url.hostname !== "github.com" ||
            url.port ||
            url.username ||
            url.password ||
            url.search ||
            url.hash ||
            url.pathname.toLowerCase() !== expectedPath.toLowerCase()
        ) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
}
