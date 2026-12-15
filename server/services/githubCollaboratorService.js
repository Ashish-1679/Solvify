const {
    getInstallationAccessToken
} = require('./githubInstallationService');

const {
    installationRequest
} = require('./githubInstallationApiService');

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