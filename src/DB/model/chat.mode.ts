import mongoose, { Schema, Types,model,models} from "mongoose";



export interface IMessage{
    content:string,
    createdBy:Types.ObjectId,
    createdAt?:Date,
    updatedAT?:Date,
}

export interface IChat{
    participants:Types.ObjectId[],
    messages:IMessage[],
    createdBy:Types.ObjectId,
    group?:string,
    groupImage:string,
    roomId:string,
    createdAt:Date,
    updatedAT:Date,
}

const messageSchema=new Schema<IMessage>({
    content:{type:String,required:true},
    createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    createdAt:{type:Date,default:Date.now},
    updatedAT:{type:Date,default:Date.now},
},{
    timestamps:true
})

const chatSchema=new Schema<IChat>({
    participants:[{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true}],
    createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
    messages:[{type:mongoose.Schema.Types.ObjectId,ref:"Message"}],
    group:{type:String},
    groupImage:{type:String},
    roomId:{type:String},
    createdAt:{type:Date,default:Date.now},
    updatedAT:{type:Date,default:Date.now},
},{
    timestamps:true
})

const chatModel=models.Chat||model<IChat>("Chat",chatSchema)

export default chatModel




// export  class chatService{
//     private _chatModel= new ChatRepository(chatModel)
//     constructor(){}

//     getChat=async(req:Request,res:Response,next:NextFunction){
//         const {userId}=req.params
//         const chat = await this._chatModel.findOne({
//             participants:{
//                 $all:[userId,req.user._id]
//              group:{$exits:false}
//             },undefined,{
//                 populate:[{
//                     path:"participants"
//                 }]
//             }
//         })
//         if(!chat){
//             throw new AppError("chat not found",404)
//         }
//         return res.status(200).json({message:"success",chat})
//     }
// }