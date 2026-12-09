const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const generateGitHubAppJWT = () => {
    const privateKey = fs.readFileSync(
        path.resolve(process.env.GITHUB_PRIVATE_KEY_PATH),
        'utf8'
    );

    const now = Math.floor(Date.now() / 1000);

    const payload = {
        iat: now - 60,
        exp: now + 9 * 60,
        iss: process.env.GITHUB_CLIENT_ID
    };

    const token = jwt.sign(payload, privateKey, {
        algorithm: 'RS256'
    });

    return token;
};

module.exports = { generateGitHubAppJWT };