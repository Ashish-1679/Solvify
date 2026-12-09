const mongoose = require("mongoose");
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
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED"],
      default: "OPEN",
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
}
  },
  {
    timestamps: true,
  }
);
const Problem = mongoose.model("Problem", problemSchema);
module.exports = Problem;