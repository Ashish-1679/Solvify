const {
    getInstallationAccessToken
} = require('./githubInstallationService');

const {
    installationRequest
} = require('./githubInstallationApiService');

const getValidatedInvitationUrl = (
    invitationUrl,
    repository,
    invitationId
) => {
    if (
        typeof invitationUrl !== 'string' ||
        !repository?.owner ||
        !repository?.name ||
        !/^[A-Za-z0-9_.-]+$/.test(repository.owner) ||
        !/^[A-Za-z0-9_.-]+$/.test(repository.name) ||
        !Number.isSafeInteger(invitationId) ||
        invitationId <= 0
    ) {
        return null;
    }

    try {
        const url = new URL(invitationUrl);
        const expectedPath =
            `/${repository.owner}/${repository.name}/invitations/${invitationId}`;

        if (
            url.protocol !== 'https:' ||
            url.hostname !== 'github.com' ||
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
};

const getCollaboratorPermission = async (
    repository,
    username
) => {
    const response = await installationRequest(
        repository.installationId,
        `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/collaborators/${encodeURIComponent(username)}/permission`
    );

    if (response.status === 404) {
        return 'none';
    }

    if (!response.ok) {
        throw new Error(
            'Unable to check collaborator permission'
        );
    }

    const data = await response.json();

    return data.permission;
};

const inviteCollaborator = async (
    repository,
    username
) => {
    const response = await installationRequest(
        repository.installationId,
        `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/collaborators/${encodeURIComponent(username)}`,
        'PUT'
    );

    if (response.status === 201) {
        const invitation = await response.json();

        return {
            invitationId: invitation.id,
            invitationUrl: getValidatedInvitationUrl(
                invitation.html_url,
                repository,
                invitation.id
            ),
            invitationCreated: true
        };
    }

    if (response.status === 204) {
        return {
            invitationId: null,
            invitationCreated: false
        };
    }

    throw new Error(
        'Unable to invite GitHub collaborator'
    );
};

const removeCollaborator = async (
    repository,
    username
) => {
    const response = await installationRequest(
        repository.installationId,
        `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/collaborators/${encodeURIComponent(username)}`,
        'DELETE'
    );

    if (response.status !== 204) {
        throw new Error(
            'Unable to remove GitHub collaborator'
        );
    }

    return true;
};

const cancelInvitation = async (
    repository,
    invitationId
) => {
    const response = await installationRequest(
        repository.installationId,
        `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/invitations/${invitationId}`,
        'DELETE'
    );

    if (response.status !== 204) {
        throw new Error(
            'Unable to cancel GitHub invitation'
        );
    }

    return true;
};

module.exports = {
    getCollaboratorPermission,
    inviteCollaborator,
    removeCollaborator,
    cancelInvitation
};