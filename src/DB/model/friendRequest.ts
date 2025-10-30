import mongoose, { model, models, Schema, Types } from "mongoose";



export interface IFriendRequest {
    sentBy: Types.ObjectId,
    sentTo: Types.ObjectId,
     acceptedAt?:Date,


}


export const friendRequestSchema=new Schema<IFriendRequest>({
    sentBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    sentTo:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    acceptedAt:{type:Date}
},{timestamps:true,strictQuery:true})

friendRequestSchema.pre(["find","findOne","findOneAndUpdate","findOneAndDelete"], function(next) {
    const query = this.getQuery();
    const {paranoid,...rest}=query
    if(paranoid===false){
        this.setQuery({...rest,deletedAt:{$exists:true}})
    }else{
        this.setQuery({...rest,deletedAt:{$exists:false}})
    }
    next();
})



const friendRequestModel = models.FriendRequest || model<IFriendRequest>("FriendRequest", friendRequestSchema);
export default friendRequestModel