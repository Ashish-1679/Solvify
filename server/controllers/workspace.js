
const User = require('../models/user.js');
const Problem = require('../models/problem.js');
const STATUS = require('../constants/problemStatus');

const ACTIVE_STATUSES = [
    STATUS.IN_DISCUSSION,
    STATUS.ACTIVE_CODING,
    STATUS.PR_SUBMITTED
];
const getSolverDashboard = async (req, res) => {
    try {
        const user_id = req.user.id;

        if (!user_id) {
            return res.status(403).json({
                success: false,
                message: "Require the User id"
            });
        }

        const pending_requests = await Problem.find({
            pendingRequests: user_id,
            status: STATUS.OPEN
        }).select('-githubRepository');

        const user = await User.findById(user_id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not Found"
            });
        }

        const active_problems = await Problem.find({
            helperId: user_id,
            status: { $in: ACTIVE_STATUSES }
        }).select('-githubRepository');

        return res.status(200).json({
            success: true,
            message: "Fetched Successfully",
            pending_requests,
            active_problems
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: "Error while getting the sent requests"
        });
    }
};
const getAskerDashboard = async (req,res) =>{
    try{
         
         const user_id = req.user.id;
     if(!user_id){
        return res.status(403).json({success:false,message:"Require the User id"});
    }
    
    const open_problems = await Problem.find({
    askerId: user_id,
    status: STATUS.OPEN
});
   
    const user = await User.findById(user_id);
    if(!user) return res.status(404).json({success:false,message:"User not Found"});
   const active_problems = await Problem.find({
    askerId: user_id,
    status: { $in: ACTIVE_STATUSES }
});

   const resolved_problems = await Problem.find({
    askerId: user_id,
    status: STATUS.COMPLETED
});
       
        return res.status(200).json({success:true,message:"Fetched Successfully",open_problems,active_problems,resolved_problems});
    }
    catch(err){
                return res.status(500).json({success:false,message:"Error while fetching the askerDashboard"});

    }
}
const getSolverHistory = async(req,res) =>{
     try{
         const user_id = req.user.id;
     if(!user_id){
        return res.status(403).json({success:false,message:"Require the User id"});
    }
    const user = await User.findById(user_id);
    if(!user) return res.status(404).json({success:false,message:"User not Found"});
     const resolved_problems = await Problem.find({
    helperId: user_id,
    status: STATUS.COMPLETED
}).select('-githubRepository');
        return res.status(200).json({success:true,message:"Fetched Successfully",resolved_problems});
}
catch(err){
     return res.status(500).json({success:false,message:"Error while fetching the History"});

}
}
module.exports = {getSolverHistory,getSolverDashboard,getAskerDashboard};