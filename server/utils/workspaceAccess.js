const STATUS = require('../constants/problemStatus');

const workspaceStatuses = [
    STATUS.IN_DISCUSSION,
    STATUS.ACTIVE_CODING,
    STATUS.PR_SUBMITTED,
    STATUS.COMPLETED
];

const canAccessWorkspace = (problem, userId) => {
    if (!problem || !userId) {
        return false;
    }

    const isAsker =
        String(problem.askerId) === String(userId);

    const isHelper =
        problem.helperId &&
        String(problem.helperId) === String(userId);

    return Boolean(
        (isAsker || isHelper) &&
        workspaceStatuses.includes(problem.status)
    );
};

const canSendMessage = (problem, userId) => {
    return (
        canAccessWorkspace(problem, userId) &&
        problem.status !== STATUS.COMPLETED
    );
};

module.exports = {
    canAccessWorkspace,
    canSendMessage
};