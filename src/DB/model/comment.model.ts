import mongoose, { HydratedDocument, Schema ,Types,model,models} from "mongoose";
import { IPost } from "./post.model";

export enum AllowCommentEnum{
    allow="allow",
    deny="deny",
}

export enum AvailabilityEnum{
    public="public",
    private="private",
    friends="friends"
}

export enum OnModelEnum{
    post="Post",
    comment="Comment"
}

export interface IComment {
    content: string,
    attachments?: string[],
    assetFolderId?: string,

    createdBy: Types.ObjectId,
    tags?:Types.ObjectId[],
    likes?:Types.ObjectId[],
    postId:Types.ObjectId,
    commentId?:Types.ObjectId,
    refId:Types.ObjectId,
    onModel:OnModelEnum,
      deletedAt?:Date,
      restoredAT?:Date,
      isFrozen?:boolean,
      deletedBy?:Types.ObjectId,
      restoredBy?:Types.ObjectId,
}


export const commentSchema=new Schema<IComment>({
    content:{type:String,minLength:5,maxlength:20000,required:function(){return this.attachments?.length===0}},
    attachments:[{type:String}],
    assetFolderId:{type:String},
    createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    tags:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
    likes:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
    postId:{type:mongoose.Schema.Types.ObjectId,ref:"Post",required:true},
    commentId:{type:mongoose.Schema.Types.ObjectId,ref:"Comment"},
    refId:{type:mongoose.Schema.Types.ObjectId,refPath:"onModel",required:true},
    onModel:{type:String,enum:OnModelEnum,required:true},
    isFrozen:{type:Boolean,default:false},
    deletedAt:{type:Date},
    restoredAT:{type:Date},
    deletedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
    restoredBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
},{timestamps:true,strictQuery:true, toObject:{virtuals:true},
toJSON:{virtuals:true}})

commentSchema.pre(["find","findOne","findOneAndUpdate","findOneAndDelete"], function(next) {
    const query = this.getQuery();
    const {paranoid,...rest}=query
    if(paranoid===false){
        this.setQuery({...rest,deletedAt:{$exists:true}})
    }else{
        this.setQuery({...rest,deletedAt:{$exists:false}})
    }
    next();
})

commentSchema.virtual("replies",{
    ref:"Comment",
    localField:"_id",
    foreignField:"commentId"
})

const commentModel = models.Comment || model<IComment>("Comment", commentSchema);
export default commentModel