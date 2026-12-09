const User = require('../models/user.js');
const Problem = require('../models/problem.js');

const createProblem = async (req, res) => {
    try {
        const {
            title,
            description,
            tags,
            repositoryId,
            installationId
        } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: 'Title and description are required'
            });
        }

        if (
            !Number.isSafeInteger(repositoryId) ||
            repositoryId <= 0 ||
            !Number.isSafeInteger(installationId) ||
            installationId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Select a valid GitHub repository'
            });
        }

        const repository = await validateRepository(
            req.user.id,
            installationId,
            repositoryId
        );

        const problem = await Problem.create({
            title,
            description,
            tags,
            askerId: req.user.id,
            githubRepository: repository,
            status: 'OPEN'
        });

        return res.status(201).json({
            success: true,
            message: 'Problem created successfully',
            problem
        });

    } catch (error) {

        if (error.code === 'REPOSITORY_ACCESS_DENIED') {
            return res.status(403).json({
                success: false,
                message: error.message
            });
        }

        if (error.code === 'GITHUB_RECONNECT_REQUIRED') {
            return res.status(409).json({
                success: false,
                message: 'Reconnect your GitHub account'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid problem details'
            });
        }

        console.error('Problem creation failed:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Unable to create problem'
        });
    }
};


const getOpenProblems = async(req,res)=>{
   try{
      const problems = await Problem.find({
        askerId : {$ne:req.user.id},
        status : "OPEN",
      });
      return res.status(200).json({
    success: true,
    problems
});

   }
   catch(err){
     return res.status(500).json({
            success: false,
            message: err.message
        });
   }
}
const getProblemsPostedByMe = async(req,res)=>{
    try{
     const problems = await Problem.find({
        askerId : req.user.id,
        status : "OPEN",
     });
     return res.status(200).json({
        success: true,
        problems
     });
    }
    catch(err){
          return res.status(500).json({
            success: false,
            message: err.message
        });
    }
}
const getProblemById = async(req,res) =>{
   try{
          const problem  = await Problem.findById(req.params.id);
          if (!problem) {
    return res.status(404).json({
        success: false,
        message: "Problem not found"
    });
}
          return res.status(200).json({success:true,problem});
   }
   catch(err){
     return res.status(500).json({
        success:false,
         message : err.message
     });
   }
}

const deleteProblem = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);

        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found"
            });
        }

        if (problem.askerId.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to delete this problem"
            });
        }

        if (problem.status !== "OPEN") {
            return res.status(400).json({
                success: false,
                message: "Only open problems can be deleted"
            });
        }

        // Delete only if the problem is still OPEN.
        const deletedProblem = await Problem.findOneAndDelete({
            _id: problem._id,
            askerId: req.user.id,
            status: "OPEN"
        });

        if (!deletedProblem) {
            return res.status(400).json({
                success: false,
                message: "Problem has already been changed or deleted"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Problem deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting problem:", err.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete problem"
        });
    }
};

    
const resolveProblem = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);
        if (!problem) {
            return res.status(404).json({
                success: false,
                message: "Problem not found"
            });
        }
        if (problem.askerId.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Only the asker can resolve this problem"
            });
        }
        if (problem.status !== "IN_PROGRESS") {
            return res.status(400).json({
                success: false,
                message: "Problem is not currently in progress"
            });
        }

        if (!problem.helperId) {
            return res.status(400).json({
                success: false,
                message: "No helper is assigned to this problem"
            });
        }

        const helper = await User.findById(problem.helperId);

        if (!helper) {
            return res.status(404).json({
                success: false,
                message: "Helper not found"
            });
        }
        const updatedProblem = await Problem.findOneAndUpdate(
            {
                _id: problem._id,
                askerId: req.user.id,
                status: "IN_PROGRESS",
                helperId: problem.helperId
            },
            {
                $set: { status: "RESOLVED" }
            },
            { new: true }
        );

        if (!updatedProblem) {
            return res.status(400).json({
                success: false,
                message: "Problem has already been resolved or changed"
            });
        }

try {
    const io = req.app.get("io");
    const room = problem._id.toString();

    const sockets = await io.in(room).fetchSockets();

    for (const socket of sockets) {
        await socket.leave(room);
    }
} catch (socketError) {
    console.error(
        "Unable to clean up resolved problem room:",
        socketError.message
    );
}
        return res.status(200).json({
            success: true,
            message: "Problem resolved successfully"
        });
    } catch (err) {
        console.error("Error resolving problem:", err.message);

        return res.status(500).json({
            success: false,
            message: "Unable to resolve problem"
        });
    }
};


const reopenProblem = async (req, res) => {
    try {
        const problem = await Problem.findById(req.params.id);

        if(!problem){
            return res.status(404).json({
                success: false,
                message: "Problem not found"
            });
        }

        if(problem.askerId.toString() !== req.user.id){
            return res.status(403).json({
                success: false,
                message: "Only the asker can reopen this problem"
            });
        }

        if(problem.status !== "IN_PROGRESS"){
            return res.status(400).json({
                success: false,
                message: "Only problems in progress can be reopened"
            });
        }
        const previousHelperId = problem.helperId?.toString();


      if (problem.helperId) {
    const alreadyRejected = problem.rejectedHelpers.some(
        id => id.toString() === problem.helperId.toString()
    );

    if (!alreadyRejected) {
        problem.rejectedHelpers.push(problem.helperId);
    }
}

        problem.status = "OPEN";
        problem.helperId = null;

        await problem.save();
if(previousHelperId){
    const io = req.app.get("io");
    const room = req.params.id;
    const sockets = await io.in(room).fetchSockets();
    for(const socket of sockets){
        if (socket.userId?.toString() === previousHelperId) {
                    await socket.leave(room);
                }
    }
}
        return res.status(200).json({
            success: true,
            message: "Problem reopened successfully"
        });
    }
    catch(err){
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};
module.exports = {createProblem,getOpenProblems,getProblemsPostedByMe,
    getProblemById,deleteProblem,resolveProblem,reopenProblem
}