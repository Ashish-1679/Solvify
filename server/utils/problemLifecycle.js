const STATUS = require('../constants/problemStatus');

const allowedTransitions = {
    [STATUS.OPEN]: [
        STATUS.IN_DISCUSSION
    ],

    [STATUS.IN_DISCUSSION]: [
        STATUS.ACTIVE_CODING,
        STATUS.OPEN
    ],

    [STATUS.ACTIVE_CODING]: [
        STATUS.PR_SUBMITTED,
        STATUS.OPEN
    ],

    [STATUS.PR_SUBMITTED]: [
        STATUS.ACTIVE_CODING,
        STATUS.COMPLETED,
        STATUS.OPEN
    ],

    [STATUS.COMPLETED]: []
};

const canTransition = (currentStatus, nextStatus) => {
    return (
        allowedTransitions[currentStatus] || []
    ).includes(nextStatus);
};

module.exports = { canTransition };