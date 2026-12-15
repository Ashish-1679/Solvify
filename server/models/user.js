const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username:{
        type:String,
        unique:true,
        required:true,
        trim:true,
    },
     email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      select:false,
    },

    reputation: {
      type: Number,
      default: 0,
      min: 0,
    },
    githubId: {
    type: String,
    unique: true,
    sparse: true,
},

githubUsername: {
    type: String,
    default: null,
},

githubAccessToken: {
    type: String,
    default: null,
    select: false,
},

githubRefreshToken: {
    type: String,
    default: null,
    select: false,
},
githubRefreshTokenExpiresAt: {
    type: Date,
    default: null,
},
githubTokenExpiresAt: {
    type: Date,
    default: null,
},

githubConnected: {
    type: Boolean,
    default: false,
},
bio: {
    type: String,
    trim: true,
    maxlength: 300,
    default: ""
},

skills: {
    type: [String],
    default: []
},
  },
  {
    timestamps: true,

});
const User = mongoose.model("User",userSchema);
module.exports = User;