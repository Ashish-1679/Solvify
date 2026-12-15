const parsePullRequestUrl = (prUrl) => {

    if (typeof prUrl !== 'string') {
        return null;
    }

    try {
        const url = new URL(prUrl.trim());

        if (
            url.origin !== 'https://github.com' ||
            url.username ||
            url.password
        ) {
            return null;
        }

        const match = url.pathname.match(
            /^\/([a-zA-Z0-9-]+)\/([a-zA-Z0-9_.-]+)\/pull\/([1-9]\d*)\/?$/
        );

        if (!match) {
            return null;
        }

        const number = Number(match[3]);

        if (!Number.isSafeInteger(number)) {
            return null;
        }

        return {
            owner: match[1],
            repo: match[2],
            number
        };

    } catch (err) {
        return null;
    }
};

module.exports = {
    parsePullRequestUrl
};