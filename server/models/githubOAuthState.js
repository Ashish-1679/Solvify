
const mongoose = require('mongoose');

const githubOAuthStateSchema = new mongoose.Schema({
    state: {
        type: String,
        required: true,
        unique: true,
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },

    expiresAt: {
        type: Date,
        required: true,
        expires: 0,
    },
    codeVerifier: {
    type: String,
    required: true,
},
returnTo: {
    type: String,
    default: '/explore',
},
});

const GitHubOAuthState = mongoose.model(
    'GitHubOAuthState',
    githubOAuthStateSchema
);

module.exports = GitHubOAuthState;
