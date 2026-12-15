const {
    installationRequest
} = require('./githubInstallationApiService');

const getPullRequest = async (
    repository,
    pullNumber
) => {

    const response = await installationRequest(
        repository.installationId,
        `/repos/${encodeURIComponent(repository.owner)}/${encodeURIComponent(repository.name)}/pulls/${pullNumber}`
    );

    if (response.status === 404) {
        const error = new Error(
            'Pull request not found or inaccessible'
        );

        error.code = 'PR_NOT_FOUND';

        throw error;
    }

    if (!response.ok) {
        throw new Error(
            'Unable to retrieve pull request'
        );
    }

    const data = await response.json();

    return data;
};

module.exports = {
    getPullRequest
};