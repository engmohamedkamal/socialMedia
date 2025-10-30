import { NextFunction, Request, Response } from "express";
import { ChatRepository } from "../../DB/repositories/chat.repository";
import chatModel from "../../DB/model/chat.mode";
import { AppError } from "../../utils/classError";
import { Server, Socket } from "socket.io";
import { UserRepository } from "../../DB/repositories/user.repository";
import { userModel } from "../../DB/model/user.model";
import { connectionSockets } from "../gateway/gateway";
import { Types } from "mongoose";
import { deleteFile, deleteFiles, uploadFile } from "../../utils/s3.config";
import { v4 as uuidv4 } from 'uuid';



export class ChatService{

    constructor(){}
    private _userModel=new UserRepository(userModel)
    private _chatModel=new ChatRepository(chatModel)

    getChat=async(req:Request,res:Response,next:NextFunction)=>{
        const {userId}=req.params
        let {page=1,limit=5}=req.query as unknown as {page:number,limit:number}
        if(page<0|| !page) page =1
        page =page*1||1
        const chat = await this._chatModel.findOne({
            participants:{$all:[userId,req.user?._id]},
            group: { $exists: false }
        }, {
            messages: {
                $slice: [
                    -(page*limit),limit
                ]
            }
        }, {
            populate: [{
                path:"participants"
            }]
        })
        if(!chat){
            throw new AppError("chat not found",404)
        }
            return res.status(200).json({message:"success",chat})     
      }
      getGroupChat=async(req:Request,res:Response,next:NextFunction)=>{
        const {groupId}=req.params

        const chat = await this._chatModel.findOne({
            _id:groupId,
            participants:{$in:[req.user?._id]},
            group: { $exists: true }
        }, undefined, {
            populate: [{
                path:"messages.createdBy"
            }]
        })
        if(!chat){
            throw new AppError("chat not found",404)
        }
            return res.status(200).json({message:"success",chat})     
      }
      sayHi=(data:any,socket:Socket,io:Server)=>{
        console.log(data);
      }
  
      sendMessage=async(data:any,socket:Socket,io:Server)=>{
        console.log(data);
        const{content,sendTo}=data
        const createdBy=socket.data.user._id
        const user =await this._userModel.findOne({_id:sendTo,
            friends:{$in:[createdBy]}
        })
        if(!user){
            throw new AppError("user not found",404)
          }
          const chat = await this._chatModel.findOneAndUpdate({
            participants:{$all:[createdBy,sendTo]},
            group:{$exists:false}
        },{
            $push:{
                messages:{
                    content,
                    createdBy
                }
            }
        })
        if(!chat){
            const newChat=await this._chatModel.create({
                participants:[createdBy,sendTo],
                createdBy,
                messages:[{
                    content,
                    createdBy
                }]
            })
            if(!newChat){
                throw new AppError("chat not created ",404)
            }
        }
        io.to(connectionSockets.get(createdBy.toString())!).emit("successMessage",{content})
        io.to(connectionSockets.get(sendTo.toString())!).emit("newMessage",{content,from:socket.data.user})
      }

      createGroupChat=async(req:Request,res:Response,next:NextFunction)=>{
        let {group,groupImage,participants}=req.body
        const createdBy=req.user?._id as Types.ObjectId
        const dbParticipants=participants.map((participants:string)=>Types.ObjectId.createFromHexString(participants))
        const users = await this._userModel.find({
            filter:{
                _id:{
                    $in:dbParticipants
                },
                friends:{
                    $in:[createdBy]
                }
            }
        })
        if(users.length !== participants.length){
            throw new AppError("some users not found",404)
        }
        const roomId=group.replaceAll(/\s+/g,"-")+"-"+uuidv4()
        if(req.file){
            groupImage= await uploadFile({
                path:`chat/${roomId}`,
                file:req.file as Express.Multer.File,

            })
        }
        dbParticipants.push(createdBy)
        const chat =await this._chatModel.create({
            group,
            groupImage,
            participants,
            createdBy,
            roomId,
            messages:[]
        })
        if(!chat){
            if(groupImage){
                await deleteFile({ Key: groupImage });
            }
            throw new AppError("chat not created",404)
        }

        return res.status(200).json({message:"success",chat})     

      }

      join_room=async(data:any,socket:Socket,io:Server)=>{
        const {roomId}=data

        const chat= await this._userModel.findOne({
            roomId,
            participants:{
                $in:[socket.data.user._id]
            }
        },{
            group:{$exists:true}
        })
        if(!chat){
            throw new AppError("chat not created",404)
      }
      socket.join(roomId)
    }

    sendGroupMessage=async(data:any,socket:Socket,io:Server)=>{
        const{content,groupId}=data
        const createdBy=socket.data.user._id

          const chat = await this._chatModel.findOneAndUpdate({
            _id:groupId,
            participants:{$all:[createdBy]},
            group:{$exists:true}
        },{
            $push:{
                messages:{
                    content,
                    createdBy
                }
            }
        }
    )
        if(!chat){

                throw new AppError("chat not found ",404)
            }
            io.to(connectionSockets.get(createdBy.toString())!).emit("successMessage", { content });
            io.to(chat.roomId!).emit("newGroupMessage", { content, from: socket.data.user,groupId:groupId});
        }
}
