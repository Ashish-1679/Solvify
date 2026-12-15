const {
    getInstallationAccessToken
} = require('./githubInstallationService');

const installationRequest = async (
    installationId,
    endpoint,
    method = 'GET'
) => {

    if (
        typeof endpoint !== 'string' ||
        !endpoint.startsWith('/') ||
        endpoint.startsWith('//')
    ) {
        throw new Error('Invalid GitHub API endpoint');
    }

    const url = new URL(
        endpoint,
        'https://api.github.com'
    );

    if (url.origin !== 'https://api.github.com') {
        throw new Error('Invalid GitHub API origin');
    }

    const token = await getInstallationAccessToken(
        installationId
    );

    const response = await fetch(url, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2026-03-10'
        },
        redirect: 'error',
        signal: AbortSignal.timeout(15000)
    });

    return response;
};

module.exports = {
    installationRequest
};