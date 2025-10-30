import { NextFunction, Request, Response } from "express"
import commentModel, { IComment, OnModelEnum } from "../../DB/model/comment.model"
import postModel, { AllowCommentEnum, AvailabilityEnum, IPost } from "../../DB/model/post.model"
import { CommentRepository } from "../../DB/repositories/comment.repository"
import { PostRepository } from "../../DB/repositories/post.repository"
import { UserRepository } from "../../DB/repositories/user.repository"
import { userModel } from "../../DB/model/user.model"
import { AppError } from "../../utils/classError"
import { deleteFiles, uploadFiles } from "../../utils/s3.config"
import { v4 as uuidv4 } from 'uuid';
import { HydratedDocument, Types } from "mongoose"
import { AvailabilityPost } from "../post/post.service"







class CommentService{
    private _userModel=new UserRepository(userModel)
    private _commentModel=new CommentRepository(commentModel)
    private _postModel=new PostRepository(postModel)

    constructor(){}


    createComment=async(req:Request,res:Response,next:NextFunction)=>{
        const {postId,commentId}=req.params
        let {content,attachments,tags,onModel}=req.body
        let doc: HydratedDocument<IPost | IComment> | null = null;

        if (commentId||onModel===OnModelEnum.comment) { 
          if(!commentId){
            throw new AppError("commentId not found", 404);
          }
          const comment = await this._commentModel.findOne(
            {
              _id: commentId,
              refId:postId
            },
            undefined,
          {
            populate:{
            path: "refId",
            match: {
              allowComment: AllowCommentEnum.allow,
              $or: AvailabilityPost(req)
            }
          }
    })
        
          if (!comment?.refId) {
            throw new AppError("comment not found", 404);
          }
        
          doc = comment;
        
        } else if (onModel !== OnModelEnum.post) {
          if(commentId){
            throw new AppError("commentId is not allowed ", 404);
          }
          doc = await this._postModel.findOne({
            _id: postId,
            allowComment: AllowCommentEnum.allow,
            $or: AvailabilityPost(req)
          });
        
          if (!doc) {
            return next(new AppError("Post not found", 404));
          }
        
        } else {
          if(commentId){
            throw new AppError("commentId is not allowed ", 404);
          }
          doc = await this._postModel.findOne({
            _id: postId,
            allowComment: AllowCommentEnum.allow,
            $or: AvailabilityPost(req)
          });
        
          if (!doc) {
            return next(new AppError("Post not found", 404));
          }
        }
        
        if(
            req?.body?.tags?.length &&((await this._userModel.find({ filter:{_id: { $in: req?.body?.tags }}})).length!==req?.body?.tags?.length)
        ){
            return next(new AppError("tags are not valid",400))
        }
        const assetFolderId=uuidv4()
        if(attachments?.length){
            attachments = await uploadFiles({
                files:req?.files as unknown as Express.Multer.File[],
                path:`users/${doc?.createdBy}/posts/${doc?.assetFolderId}/comments/${assetFolderId}`,
            })
        } 


        const comment=await this._commentModel.create({content,attachments,tags,
          assetFolderId,
          onModel,
          postId: postId as unknown as Types.ObjectId,
          refId: doc?._id as unknown as Types.ObjectId,
          createdBy:req?.user?._id as unknown as Types.ObjectId})
            if(!comment){
                await deleteFiles({urls:attachments||[]})
                return next(new AppError("Comment not created",500))
            }
         return res.status(201).json({message:"Comment created successfully",comment})
    }

    updateComment=async(req:Request,res:Response,next:NextFunction)=>{
      const {postId,commentId}=req.params
      if(!postId){
        throw new AppError("post not found ",500)
      }
      let {content,attachments,tags}=req.body
      const comment =await this._commentModel.findOne({
        _id:commentId,
        createdBy:req.user?._id,
        postId  
    })
  
    if(!comment){
        throw new AppError("failed to update or unAuthorized ",500)
    }
    if(content){
      comment.content=content
  }
  if (req.files?.length) {
    if (comment.attachments?.length) {
      await deleteFiles({ urls: comment.attachments });
    }
      comment.attachments = await uploadFiles({
           files:req?.files as unknown as Express.Multer.File[],
           path:`users/${req?.user?._id}/comments/${comment.assetFolderId}`,
       })
   }
      if(req?.body?.tags?.length){
        if(
            req?.body?.tags?.length &&((await this._userModel.find({filter:{_id: { $in: req?.body?.tags }}})).length!==req?.body?.tags?.length)
        ){
            return next(new AppError("tags are not valid",400))
        }
        comment.tags = tags;
     }
     await comment.save()
     res.status(200).json({message:"Comment updated successfully"})
    }

    freezeComment=async(req:Request,res:Response,next:NextFunction)=>{
      const {postId,commentId}=req.params
      if(!postId){
        throw new AppError("post not found ",500)
      }
      if(!commentId){
        throw new AppError("comment not found",500)
    }
      let comment =await this._commentModel.findOneAndUpdate({
        _id:commentId,
        createdBy:req.user?._id,
        isFrozen:false,
        deletedAt:{$exists:false},
        postId  
    },{
      isFrozen:true,
      deletedAt:new Date(),
      deletedBy:req.user?._id,
      changeCredentials:new Date(),
    })
    if (!comment) {
      throw new AppError("Failed to freeze comment or not authorized", 403);
    }

     res.status(200).json({message:"Comment frozen successfully",comment})
    }

    unfreezeComment=async(req:Request,res:Response,next:NextFunction)=>{
      const {postId,commentId}=req.params
      if(!postId){
        throw new AppError("post not found ",500)
      }
      if(!commentId){
        throw new AppError("comment not found",500)
    }
  
      let comment =await this._commentModel.findOneAndUpdate({
        _id:commentId,
        createdBy:req.user?._id,
        isFrozen:true,
        postId,
        paranoid:false
    },{
      $set:{
        isFrozen:false,
        restoredAT:new Date(),
        restoredBy:req.user?._id,
      },
      $unset:{
        deletedAt:"",
        deletedBy:""
      }
    })
    if (!comment) {
      throw new AppError("Failed to unfreeze comment or not authorized", 403);
    }

     res.status(200).json({message:"Comment unfreeze successfully"})
    }

    deleteComment=async(req:Request,res:Response,next:NextFunction)=>{
      const {postId,commentId}=req.params
      if(!postId){
        throw new AppError("post not found ",500)
      }
      if(!commentId){
        throw new AppError("comment not found",500)
    }
    const comment = await this._commentModel.findOne({
      _id: commentId,
      postId,
      createdBy: req.user?._id,
    })
    if (!comment) {
      throw new AppError("Comment not found or not authorized", 404);
    }
  
    await this._commentModel.deleteOne({ _id: commentId })
    await this._commentModel.deleteMany({ refId: commentId, onModel: "Comment" })
  
    res.status(200).json({message: "Comment deleted successfully",});
    }

    getCommentsWithReply=async(req:Request,res:Response,next:NextFunction)=>{
      const {postId,commentId}=req.params
      if(!postId){
        throw new AppError("post not found ",500)
      }
      if(!commentId){
        throw new AppError("comment not found",500)
    }
      const comment= await this._commentModel.findById(commentId)
       if (!comment){
       throw new AppError("Post not found",404)
      }
      const replies= await this._commentModel.find({ filter:{refId: commentId, onModel: "Comment" }});
      return res.status(200).json({message:"success to get post and comments",replies,comment})
    }
    }
    

export default new CommentService()