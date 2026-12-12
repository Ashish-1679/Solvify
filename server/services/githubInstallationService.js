const { githubRequest } = require('./githubApiService');
const { generateGitHubAppJWT } =
    require('../utils/githubAppJwt');
const getUserInstallations = async (userId) => {
    const installations = [];
    let page = 1;

    while (true) {
        const data = await githubRequest(
            userId,
            `/user/installations?per_page=100&page=${page}`
        );

        installations.push(...data.installations);

        if (data.installations.length < 100) {
            break;
        }

        page++;
    }
    return installations;
};
const getInstallationAccessToken = async (installationId) => {
    const appJWT = generateGitHubAppJWT();

    const response = await fetch(
        `https://api.github.com/app/installations/${installationId}/access_tokens`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${appJWT}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2026-03-10'
            },
            signal: AbortSignal.timeout(15000)
        }
    );

    const data = await response.json();

    if (!response.ok || !data.token) {
        throw new Error(
            'Unable to generate installation access token'
        );
    }

    return data.token;
};

const getInstallationRepositories = async (
    userId,
    installationId
) => {
    const repositories = [];
    let page = 1;

    while (true) {
        const data = await githubRequest(
            userId,
            `/user/installations/${installationId}/repositories?per_page=100&page=${page}`
        );

        repositories.push(...data.repositories);

        if (data.repositories.length < 100) {
            break;
        }

        page++;
    }

    return repositories;
};
const getUserRepositories = async (userId) => {

    const installations = await getUserInstallations(userId);

    const repositories = [];

    for (const installation of installations) {

        // Initially support personal accounts only
        if (installation.account.type !== 'User') {
            continue;
        }

        const repos = await getInstallationRepositories(
            userId,
            installation.id
        );

        for (const repo of repos) {

            if (repo.archived || repo.disabled) {
                continue;
            }

            if (!repo.permissions?.admin) {
                continue;
            }

            repositories.push({
                repositoryId: repo.id,
                installationId: installation.id,
                name: repo.name,
                fullName: repo.full_name,
                owner: repo.owner.login,
                private: repo.private,
                url: repo.html_url,
                defaultBranch: repo.default_branch
            });
        }
    }

    return repositories;
};
const validateRepository = async (
    userId,
    installationId,
    repositoryId
) => {
    const repositories = await getUserRepositories(userId);

    const repository = repositories.find(
        repo =>
            String(repo.repositoryId) === String(repositoryId) &&
            String(repo.installationId) === String(installationId)
    );

    if (!repository) {
        const error = new Error(
            'Repository not found or access denied'
        );

        error.code = 'REPOSITORY_ACCESS_DENIED';
        throw error;
    }

    return repository;
};
module.exports = {
    getUserInstallations,
    getInstallationAccessToken,
    getInstallationRepositories,
    getUserRepositories,
    validateRepository
};