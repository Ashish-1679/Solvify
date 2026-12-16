
const crypto = require('crypto');
const GitHubOAuthState = require('../models/githubOAuthState');
const { encryptToken } = require('../utils/tokenEncryption');
const User = require('../models/user');
const {
    getUserInstallations,
    getUserRepositories
} = require('../services/githubInstallationService');

const getOAuthReturnPath = (returnTo) => {
    if (returnTo === '/create-problem') {
        return returnTo;
    }

    if (
        typeof returnTo === 'string' &&
        returnTo.length === 34 &&
        /^\/problems\/[a-f\d]{24}$/i.test(returnTo)
    ) {
        return returnTo;
    }

    return '/explore';
};

const redirectOAuthResult = (res, returnTo, result) => {
    const redirectUrl = new URL(
        getOAuthReturnPath(returnTo),
        process.env.FRONTEND_URL
    );
    redirectUrl.searchParams.set('github', result);
    return res.redirect(redirectUrl.toString());
};

const connectGitHub = async (req, res) => {
    try {
        // 1. Generate a random state
        const state = crypto.randomBytes(32).toString('hex');
        const returnTo = getOAuthReturnPath(req.query.returnTo);

        // 2. Calculate expiry time (10 minutes)
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
const codeVerifier = crypto.randomBytes(32).toString('base64url');
const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');
        // 3. Store state and the logged-in user's ID
        await GitHubOAuthState.create({
    state,
    userId: req.user.id,
    codeVerifier,
    returnTo,
    expiresAt,
});

        // 4. Prepare GitHub authorization URL
        const params = new URLSearchParams({
            client_id: process.env.GITHUB_CLIENT_ID,
            redirect_uri: process.env.GITHUB_CALLBACK_URL,
            state,
            code_challenge: codeChallenge,
code_challenge_method: 'S256',
        });

        const githubUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;

        // 5. Redirect the browser to GitHub
return res.status(200).json({
    success: true,
    githubUrl
});
    } catch (error) {
        console.error('GitHub connection error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to connect GitHub',
        });
    }
};


const githubCallback = async (req, res) => {
    let savedState;

    try {
        // 1. Receive parameters from GitHub
        const { code, state, error } = req.query;

        // 2. Check whether state was received
       if (typeof state !== 'string' || !state.trim()) {
            return redirectOAuthResult(res, '/explore', 'error');
        }

        // 3. Find and delete the matching state record
        savedState = await GitHubOAuthState.findOneAndDelete({
            state,
        });

        // 4. Validate the state
        if (!savedState) {
            return redirectOAuthResult(res, '/explore', 'error');
        }

        // 5. Check expiry manually
        if (savedState.expiresAt <= new Date()) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        // 6. Check whether the user denied authorization
        if (error) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        // 7. Check whether authorization code was received
        if (typeof code !== 'string' || !code.trim()) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        // We will exchange the code for tokens in the next step.

        // 8. Exchange authorization code for GitHub tokens
        const tokenResponse = await fetch(
            'https://github.com/login/oauth/access_token',
            {
                method: 'POST',

                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/x-www-form-urlencoded',
                },

                body: new URLSearchParams({
                    client_id: process.env.GITHUB_CLIENT_ID,
                    client_secret: process.env.GITHUB_CLIENT_SECRET,
                    code,
                    redirect_uri: process.env.GITHUB_CALLBACK_URL,
                    code_verifier: savedState.codeVerifier,
                }),
            }
        );

        // 9. Read GitHub's JSON response
        const tokenData = await tokenResponse.json();

        // 10. Check whether GitHub issued an access token
        if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
            console.error('GitHub token exchange failed:', tokenData.error);

            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        // Token exchange successful.
        // Next, we will retrieve the GitHub user's identity
        // and securely save the tokens.
        // 11. Get the authenticated GitHub user's details
        const githubResponse = await fetch(
            'https://api.github.com/user',
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${tokenData.access_token}`,
                    'Accept': 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2026-03-10',
                },
            }
        );

        const githubUser = await githubResponse.json();

        // 12. Check GitHub API response
        if (!githubResponse.ok || !githubUser.id) {
            console.error('Unable to retrieve GitHub user:', githubUser);

            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }
        // 13. Check whether this GitHub account is already linked
        const existingGitHubUser = await User.findOne({
            githubId: String(githubUser.id),
        });

        if (
            existingGitHubUser &&
            !existingGitHubUser._id.equals(savedState.userId)
        ) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        console.log('Connected GitHub account:', githubUser.login);


        // 14. Ensure GitHub issued both tokens
        if (!tokenData.refresh_token || !tokenData.expires_in ||
            !tokenData.refresh_token_expires_in) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        // 15. Encrypt both tokens before storing them
        const encryptedAccessToken = encryptToken(tokenData.access_token);
        const encryptedRefreshToken = encryptToken(tokenData.refresh_token);

        // 16. Calculate token expiry dates
        const accessTokenExpiresAt = new Date(
            Date.now() + tokenData.expires_in * 1000
        );

        const refreshTokenExpiresAt = new Date(
            Date.now() + tokenData.refresh_token_expires_in * 1000
        );

        // 17. Save GitHub connection to the Solvify user
        const updatedUser = await User.findByIdAndUpdate(
            savedState.userId,
            {
                githubId: String(githubUser.id),
                githubUsername: githubUser.login,
                githubAccessToken: encryptedAccessToken,
                githubRefreshToken: encryptedRefreshToken,
                githubTokenExpiresAt: accessTokenExpiresAt,
                githubRefreshTokenExpiresAt: refreshTokenExpiresAt,
                githubConnected: true,
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!updatedUser) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        return redirectOAuthResult(res, savedState.returnTo, 'connected');

    } catch (error) {
        console.error('GitHub callback error:', error);

        if (savedState) {
            return redirectOAuthResult(res, savedState.returnTo, 'error');
        }

        return redirectOAuthResult(res, '/explore', 'error');
    }
};
const getGitHubStatus = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('githubConnected githubUsername githubId');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
            });
        }

        return res.status(200).json({
            success: true,
            githubConnected: user.githubConnected ?? false,
            githubUsername: user.githubUsername ?? null,
            githubId: user.githubId ?? null,
        });

    } catch (error) {
        console.error('GitHub status error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to retrieve GitHub status',
        });
    }
};
const installGitHubApp = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user || !user.githubConnected) {
            return res.status(400).json({
                success: false,
                message: 'Connect your GitHub account first'
            });
        }

        const installationUrl =
            `https://github.com/apps/${process.env.GITHUB_APP_SLUG}/installations/new`;

        return res.status(200).json({
            success: true,
            installationUrl
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Unable to initiate installation'
        });
    }
};
const getInstallations = async (req, res) => {
    try {
        const installations =
            await getUserInstallations(req.user.id);

        const result = installations.map(item => ({
            installationId: item.id,
            account: item.account.login,
            accountType: item.account.type,
            repositorySelection: item.repository_selection
        }));

        return res.status(200).json({
            success: true,
            installations: result
        });

    } catch (error) {
        if (error.code === 'GITHUB_RECONNECT_REQUIRED') {
            return res.status(409).json({
                success: false,
                code: error.code,
                message: 'Reconnect your GitHub account'
            });
        }

        return res.status(502).json({
            success: false,
            message: 'Unable to retrieve installations'
        });
    }
};
const getRepositories = async (req, res) => {
    try {
        const repositories = await getUserRepositories(
            req.user.id
        );

        return res.status(200).json({
            success: true,
            count: repositories.length,
            repositories
        });

    } catch (error) {

        if (error.code === 'GITHUB_RECONNECT_REQUIRED') {
            return res.status(409).json({
                success: false,
                code: error.code,
                message: 'Reconnect your GitHub account'
            });
        }

        return res.status(502).json({
            success: false,
            message: 'Unable to retrieve repositories'
        });
    }
};
module.exports = {
    connectGitHub,
    githubCallback,
    getGitHubStatus,
    installGitHubApp,
    getInstallations,
    getRepositories
};