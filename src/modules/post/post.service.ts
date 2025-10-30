import { NextFunction, Request, Response } from "express"
import postModel, { AvailabilityEnum, IPost } from "../../DB/model/post.model"
import { userModel } from "../../DB/model/user.model"
import { PostRepository } from "../../DB/repositories/post.repository"
import { UserRepository } from "../../DB/repositories/user.repository"
import { AppError } from "../../utils/classError"
import { v4 as uuidv4 } from 'uuid';
import { deleteFiles, uploadFiles } from "../../utils/s3.config"
import { ActionEnum, deletePostType, freezePostType, getPostWithCommentsType, LikePostType, LikePostTypeQuery, unfreezePostType } from "../../validation/post.validation"
import { UpdateQuery } from "mongoose"
import { CommentRepository } from "../../DB/repositories/comment.repository"
import commentModel from "../../DB/model/comment.model"

export const AvailabilityPost=(req:Request)=>{
    return [
        {availability:AvailabilityEnum.public},
        {availability:AvailabilityEnum.private,createdBy:req.user?._id},
        {availability:AvailabilityEnum.friends,createdBy:{$in:[...req.user?.friends|| [],req.user?._id]}},
    ]
}

class PostService{
    private _userModel=new UserRepository(userModel)
    private _postModel=new PostRepository(postModel)
    private _commentModel=new CommentRepository(commentModel)

    constructor(){}

createPost=async(req:Request,res:Response,next:NextFunction)=>{
        if(
            req?.body?.tags?.length &&((await this._userModel.find({ filter:{_id: { $in: req?.body?.tags }}})).length!==req?.body?.tags?.length)
        ){
            return next(new AppError("tags are not valid",400))
        }
        const assetFolderId=uuidv4()
        let attachments:string[]=[]
        if(req.files?.length){
           attachments = await uploadFiles({
                files:req?.files as unknown as Express.Multer.File[],
                path:`users/${req?.user?._id}/posts/${assetFolderId}`,
            })
        }
        const post =await this._postModel.create({
            ...req.body,
            attachments,
            assetFolderId,
            createdBy:req.user?._id
        })

        if(!post){
            await deleteFiles({urls:attachments||[]})
            throw new AppError("failed to create post",500)
        }
        res.status(201).json({message:"created scucces",post})
}

likePost=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:LikePostType=req.params as LikePostType
    const {action}:LikePostTypeQuery=req.query as LikePostTypeQuery
    let updateQuery:UpdateQuery<IPost>= {$addToSet:{likes:req.user?._id}}
    if(action===ActionEnum.unlike){
    updateQuery ={$pull:{likes:req.user?._id}}
    }
    const frozenPostCheck= await this._postModel.findById(postId)
    if (!frozenPostCheck) {
        throw new AppError("Post not found", 404)
      }
    if (frozenPostCheck?.isFrozen){
        throw new AppError("This post is frozen", 400)
     }
    const post =await this._postModel.findOneAndUpdate({_id:postId,$or:[
        {availability:AvailabilityEnum.public},
        {availability:AvailabilityEnum.private,createdBy:req.user?._id},
        {availability:AvailabilityEnum.friends,createdBy:{$in:[...req.user?.friends|| [],req.user?._id]}},

    ]},updateQuery)
    if(!post){
        throw new AppError("failed to do like ",500)
    }

    res.status(201).json({message:"liked ",post})
}

updatePost=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:LikePostType=req.params as LikePostType
 
    const post =await this._postModel.findOne({
        _id:postId,
        createdBy:req.user?._id,
        // paranoid:true
    })
    if(!post){
        throw new AppError("failed to update or unAuthorized ",500)
    }
    if(req.body.content){
        post.content=req.body.content
    }
    if(req.body.availability){
        post.availability=req.body.availability
    }
    if(req.body.allowComment){
        post.allowComment=req.body.allowComment
    }
    if(req.files?.length){
        await deleteFiles({urls:post.attachments||[]})
        post.attachments = await uploadFiles({
             files:req?.files as unknown as Express.Multer.File[],
             path:`users/${req?.user?._id}/posts/${post.assetFolderId}`,
         })
     }
     if(req?.body?.tage?.length){
        if(
            req?.body?.tags?.length &&((await this._userModel.find({filter:{_id: { $in: req?.body?.tags }}})).length!==req?.body?.tags?.length)
        ){
            return next(new AppError("tags are not valid",400))
        }
     }
     await post.save()
    res.status(201).json({message:"updated ",post})
}

getPosts=async(req:Request,res:Response,next:NextFunction)=>{
    let {page=1,limit=5}=req.query as unknown as {page:number,limit:number}
    const posts = await this._postModel.find({
        filter: {},
        options: {
            populate: [
                {
                    path: "comments",
                    match: {
                        commentId: { $exists: false },
                    },
                    populate: {
                        path: "replies",
                    },
                },
            ],
        },
    });
    
    let result=[]
    for(const post of posts){
        const comments= await this._commentModel.find({filter:{postId:post._id}})
        result.push({...post,comments})
    }
  
    //  const {currentPage,result,countDocuments,numberOfPages}=await this._postModel.paginate({filter:{},query:{page,limit}})
    // res.status(200).json({message:"Get Posts",currentPage,countDocuments,numberOfPages,posts:result})
    res.status(200).json({message:"Get Posts",posts})
}

freezePost=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:freezePostType=req.params as freezePostType
    const post= await this._postModel.findOneAndUpdate({_id:postId,deletedAt:{$exists:false},isFrozen:false,createdBy:req.user?._id},{
        $set:{
            isFrozen:true,
            frozenBy:req.user?._id,
            frozenAt:new Date()
        }    
    })
     if (!post){
     throw new AppError("Post not found",404)
    }
    return res.status(200).json({message:"Post frozen successfully"})
  }
unfreezePost=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:unfreezePostType=req.params as unfreezePostType
    const post= await this._postModel.findOneAndUpdate({_id:postId,deletedAt:{$exists:false},isFrozen:true,createdBy:req.user?._id},{
        $set:{
            isFrozen:false,
        },
        $unset:{
            frozenBy:"",
            frozenAt:""
        }
    })
     if (!post){
     throw new AppError("Post not found",404)
    }
    return res.status(200).json({message:"Post unfrozen successfully"})
  }

hardDeletePost=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:deletePostType=req.params as deletePostType
    const post= await this._postModel.deleteOne({_id:postId})
     if (!post){
     throw new AppError("Post not found",404)
    }
    await this._commentModel.deleteMany({ postId });
    return res.status(200).json({message:"deleted Post Done"})
  }

  getPostWithComments=async(req:Request,res:Response,next:NextFunction)=>{
    const {postId}:getPostWithCommentsType=req.params as getPostWithCommentsType
    const post= await this._postModel.findById(postId)
     if (!post){
     throw new AppError("Post not found",404)
    }
    const commetns = await this._commentModel.find({filter:{postId} });
    return res.status(200).json({message:"success to get post and comments",post,commetns})
  }



  //GQL
  getPostGQL=async (parent:any,args:any)=>{
    const posts= await this._postModel.find({filter:{}})
    return posts
  }


}

export default new PostService()