const crypto = require('crypto');

const verifyGitHubWebhook = (rawBody, signature) => {

    const secret = process.env.GITHUB_WEBHOOK_SECRET;

    if (
        !secret ||
        !Buffer.isBuffer(rawBody) ||
        typeof signature !== 'string'
    ) {
        return false;
    }

    if (!/^sha256=[a-f0-9]{64}$/.test(signature)) {
        return false;
    }

    const expectedSignature =
        'sha256=' +
        crypto
            .createHmac('sha256', secret)
            .update(rawBody)
            .digest('hex');

    const receivedBuffer = Buffer.from(signature);

    const expectedBuffer = Buffer.from(expectedSignature);

    if (receivedBuffer.length !== expectedBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(
        receivedBuffer,
        expectedBuffer
    );
};

module.exports = {
    verifyGitHubWebhook
};