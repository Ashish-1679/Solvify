const User = require('../models/user');
const { decryptToken } = require('../utils/tokenEncryption');
const { getValidGitHubToken } = require('./githubTokenService');

const GITHUB_API_BASE_URL = 'https://api.github.com';
const GITHUB_API_VERSION = '2026-03-10';
const REQUEST_TIMEOUT_MS = 15 * 1000;

const createReconnectError = () => {
    const error = new Error('Reconnect your GitHub account');
    error.code = 'GITHUB_RECONNECT_REQUIRED';
    return error;
};

const invalidateRejectedCredentials = async (
    userId,
    rejectedAccessToken
) => {
    const user = await User.findById(userId)
        .select('+githubAccessToken +githubRefreshToken');

    if (
        !user ||
        !user.githubConnected ||
        !user.githubAccessToken ||
        decryptToken(user.githubAccessToken) !== rejectedAccessToken
    ) {
        return;
    }

    await User.findOneAndUpdate(
        {
            _id: userId,
            githubConnected: true,
            githubAccessToken: user.githubAccessToken,
            githubRefreshToken: user.githubRefreshToken || null
        },
        {
            $set: {
                githubConnected: false
            }
        },
        {
            runValidators: true
        }
    );
};

const githubRequest = async (
    userId,
    endpoint,
    options = {}
) => {
    if (
        typeof endpoint !== 'string' ||
        !endpoint.startsWith('/') ||
        endpoint.startsWith('//')
    ) {
        throw new Error('Invalid GitHub API endpoint');
    }

    const url = new URL(endpoint, GITHUB_API_BASE_URL);

    if (url.origin !== GITHUB_API_BASE_URL) {
        throw new Error('Invalid GitHub API origin');
    }

    if (
        !options ||
        typeof options !== 'object' ||
        Array.isArray(options)
    ) {
        throw new TypeError('GitHub request options must be an object');
    }

    const unsupportedOptions = Object.keys(options)
        .filter(key => key !== 'method' && key !== 'body');

    if (unsupportedOptions.length) {
        throw new Error(
            `Unsupported GitHub request options: ${unsupportedOptions.join(', ')}`
        );
    }

    const method = options.method || 'GET';

    if (typeof method !== 'string' || !method.trim()) {
        throw new TypeError('GitHub request method must be a non-empty string');
    }

    const accessToken = await getValidGitHubToken(userId);
    const requestOptions = {
        method,
        headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': GITHUB_API_VERSION
        },
        redirect: 'error',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    };

    if (Object.prototype.hasOwnProperty.call(options, 'body')) {
        requestOptions.body = options.body;
    }

    const response = await fetch(url, requestOptions);

    if (response.status === 204) {
        return null;
    }

    if (response.status === 401) {
        let invalidationError;

        try {
            await invalidateRejectedCredentials(userId, accessToken);
        } catch (error) {
            invalidationError = error;
        }

        const error = createReconnectError();

        if (invalidationError) {
            error.cause = invalidationError;
        }

        throw error;
    }

    if (!response.ok) {
        throw new Error(
            `GitHub API request failed with status ${response.status}`
        );
    }

    return response.json();
};

module.exports = {
    githubRequest
};
