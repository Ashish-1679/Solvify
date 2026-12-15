const User = require('../models/user');
const {
    decryptToken,
    encryptToken
} = require('../utils/tokenEncryption');

const pendingRefreshes = new Map();
const ACCESS_TOKEN_REFRESH_BUFFER_MS = 60 * 1000;
const REFRESH_REQUEST_TIMEOUT_MS = 15 * 1000;

const findUserWithTokens = (userId) =>
    User.findById(userId)
        .select('+githubAccessToken +githubRefreshToken');

const createReconnectError = () => {
    const error = new Error('Reconnect your GitHub account');
    error.code = 'GITHUB_RECONNECT_REQUIRED';
    return error;
};

const tokenExpiresAfter = (expiresAt, timestamp) => {
    const expiry = new Date(expiresAt).getTime();
    return Number.isFinite(expiry) && expiry > timestamp;
};

const hasValidAccessToken = (user, timestamp = Date.now()) =>
    Boolean(
        user.githubAccessToken &&
        tokenExpiresAfter(
            user.githubTokenExpiresAt,
            timestamp + ACCESS_TOKEN_REFRESH_BUFFER_MS
        )
    );

const getLatestTokenOrThrow = async (userId) => {
    const user = await findUserWithTokens(userId);

    if (!user || !user.githubConnected) {
        throw createReconnectError();
    }

    if (hasValidAccessToken(user)) {
        return decryptToken(user.githubAccessToken);
    }

    throw new Error(
        'GitHub credentials changed during refresh; retry the request'
    );
};

const disconnectIfCredentialsMatch = async (
    userId,
    accessToken,
    refreshToken
) => User.findOneAndUpdate(
    {
        _id: userId,
        githubConnected: true,
        githubAccessToken: accessToken,
        githubRefreshToken: refreshToken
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

const requireReconnectIfCurrent = async (
    userId,
    accessToken,
    refreshToken
) => {
    const disconnectedUser = await disconnectIfCredentialsMatch(
        userId,
        accessToken,
        refreshToken
    );

    if (disconnectedUser) {
        throw createReconnectError();
    }

    return getLatestTokenOrThrow(userId);
};

const isDefinitiveRefreshRejection = (error) =>
    error === 'bad_refresh_token' ||
    error === 'invalid_grant';

const refreshGitHubToken = async (userId) => {
    const user = await findUserWithTokens(userId);

    if (!user || !user.githubConnected) {
        throw createReconnectError();
    }

    if (hasValidAccessToken(user)) {
        return decryptToken(user.githubAccessToken);
    }

    const previousAccessToken = user.githubAccessToken || null;
    const previousRefreshToken = user.githubRefreshToken || null;
    const now = Date.now();

    if (
        !previousRefreshToken ||
        !tokenExpiresAfter(user.githubRefreshTokenExpiresAt, now)
    ) {
        return requireReconnectIfCurrent(
            userId,
            previousAccessToken,
            previousRefreshToken
        );
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error(
            'GitHub OAuth client credentials are not configured'
        );
    }

    const refreshToken = decryptToken(previousRefreshToken);
    const response = await fetch(
        'https://github.com/login/oauth/access_token',
        {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                client_id: clientId,
                client_secret: clientSecret,
                grant_type: 'refresh_token',
                refresh_token: refreshToken
            }),
            signal: AbortSignal.timeout(REFRESH_REQUEST_TIMEOUT_MS)
        }
    );

    let tokenData;

    try {
        tokenData = await response.json();
    } catch (error) {
        throw new Error(
            'GitHub token refresh returned an invalid response',
            { cause: error }
        );
    }

    if (
        tokenData &&
        isDefinitiveRefreshRejection(tokenData.error)
    ) {
        return requireReconnectIfCurrent(
            userId,
            previousAccessToken,
            previousRefreshToken
        );
    }

    if (!response.ok) {
        throw new Error(
            `GitHub token refresh failed with status ${response.status}`
        );
    }

    if (
        !tokenData ||
        typeof tokenData !== 'object' ||
        typeof tokenData.access_token !== 'string' ||
        !tokenData.access_token.trim() ||
        typeof tokenData.refresh_token !== 'string' ||
        !tokenData.refresh_token.trim()
    ) {
        throw new Error(
            'GitHub token refresh returned invalid tokens'
        );
    }

    const accessTokenLifetime = Number(tokenData.expires_in);
    const refreshTokenLifetime = Number(
        tokenData.refresh_token_expires_in
    );

    if (
        !Number.isFinite(accessTokenLifetime) ||
        accessTokenLifetime <= 0 ||
        !Number.isFinite(refreshTokenLifetime) ||
        refreshTokenLifetime <= 0
    ) {
        throw new Error(
            'GitHub token refresh returned invalid expiration values'
        );
    }

    const accessTokenExpiresAt = new Date(
        Date.now() + accessTokenLifetime * 1000
    );
    const refreshTokenExpiresAt = new Date(
        Date.now() + refreshTokenLifetime * 1000
    );

    if (
        !Number.isFinite(accessTokenExpiresAt.getTime()) ||
        !Number.isFinite(refreshTokenExpiresAt.getTime())
    ) {
        throw new Error(
            'GitHub token refresh returned invalid expiration values'
        );
    }

    const encryptedAccessToken = encryptToken(tokenData.access_token);
    const encryptedRefreshToken = encryptToken(tokenData.refresh_token);

    const updatedUser = await User.findOneAndUpdate(
        {
            _id: userId,
            githubConnected: true,
            githubAccessToken: previousAccessToken,
            githubRefreshToken: previousRefreshToken
        },
        {
            $set: {
                githubAccessToken: encryptedAccessToken,
                githubRefreshToken: encryptedRefreshToken,
                githubTokenExpiresAt: accessTokenExpiresAt,
                githubRefreshTokenExpiresAt: refreshTokenExpiresAt
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!updatedUser) {
        return getLatestTokenOrThrow(userId);
    }

    return decryptToken(encryptedAccessToken);
};

const getValidGitHubToken = async (userId) => {
    if (!userId) {
        throw createReconnectError();
    }

    const key = String(userId);
    const existingRefresh = pendingRefreshes.get(key);

    if (existingRefresh) {
        return existingRefresh;
    }

    const user = await findUserWithTokens(userId);

    if (!user || !user.githubConnected) {
        throw createReconnectError();
    }

    if (hasValidAccessToken(user)) {
        return decryptToken(user.githubAccessToken);
    }

    const concurrentRefresh = pendingRefreshes.get(key);

    if (concurrentRefresh) {
        return concurrentRefresh;
    }

    const refreshPromise = refreshGitHubToken(userId);
    pendingRefreshes.set(key, refreshPromise);

    try {
        return await refreshPromise;
    } finally {
        if (pendingRefreshes.get(key) === refreshPromise) {
            pendingRefreshes.delete(key);
        }
    }
};

module.exports = {
    getValidGitHubToken
};
