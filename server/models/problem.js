const mongoose = require("mongoose");
const PROBLEM_STATUS =
    require('../constants/problemStatus');
const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    askerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    helperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
 status: {
    type: String,
    enum: Object.values(PROBLEM_STATUS),
    default: PROBLEM_STATUS.OPEN,
    required: true
},
acceptedAt: {
    type: Date,
    default: null
},

codingStartedAt: {
    type: Date,
    default: null
},

prSubmittedAt: {
    type: Date,
    default: null
},

completedAt: {
    type: Date,
    default: null
},
    pendingRequests: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    rejectedHelpers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        def: [],
      },
    ],
    githubRepository: {
    repositoryId: {
        type: Number,
        required: true
    },

    installationId: {
        type: Number,
        required: true
    },

    name: {
        type: String,
        required: true
    },

    fullName: {
        type: String,
        required: true
    },

    owner: {
        type: String,
        required: true
    },

    private: {
        type: Boolean,
        required: true
    },

    url: {
        type: String,
        required: true
    },

    defaultBranch: {
        type: String,
        required: true
    }
},
githubAccess: {

    invitationId: {
        type: Number,
        default: null
    },

    invitationUrl: {
        type: String,
        default: null
    },

    githubUserId: {
        type: String,
        default: null
    },

    githubUsername: {
        type: String,
        default: null
    },

    grantedBySolvify: {
        type: Boolean,
        default: false
    },

    cleanupStatus: {
        type: String,
        enum: [
            'NOT_REQUIRED',
            'PENDING',
            'REMOVED'
        ],
        default: 'NOT_REQUIRED'
    },

    revokedAt: {
        type: Date,
        default: null
    }
},
githubPR: {
    pullRequestId: {
        type: String,
        default: null
    },
    number: {
        type: Number,
        default: null
    },
    url: {
        type: String,
        default: null
    },
    title: {
        type: String,
        default: null
    },
    headBranch: {
        type: String,
        default: null
    },
    baseBranch: {
        type: String,
        default: null
    }
}
  },
  {
    timestamps: true,
  }
);
problemSchema.index(
    { "githubPR.pullRequestId": 1 },
    {
        unique: true,
        partialFilterExpression: {
            "githubPR.pullRequestId": {
                $type: "string"
            }
        }
    }
);
const Problem = mongoose.model("Problem", problemSchema);
module.exports = Problem;