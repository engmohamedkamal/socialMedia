import { Server, Socket } from "socket.io"
import { IUser } from "../../DB/model/user.model"
import { HydratedDocument } from "mongoose"
import { JwtPayload } from "jsonwebtoken"
import { AppError } from "../../utils/classError"
import { decodedTokenAndFetchUser, GetSignature } from "../../utils/genrateToken"
import {Server as server} from "http"
import { SocketWithUser } from "./gatewate.interface"
import { ChatGateway } from "../chat/chat.gateway"
export const connectionSockets=new Map<string,string[]>()
let io:Server|undefined=undefined


export const initializationIo=(server:server)=>{
 
 const io=new Server(server,{
    cors:{
        origin:"*"
    }
 }) 


 io.use(async(socket:SocketWithUser,next)=>{
    try {
        const { authorization } = socket.handshake.auth;
        const [prefix, token] = authorization?.split(" ") || [];
        if (!prefix || !token) {
          throw new AppError("Wrong Token",403);
        }
    const signature = await GetSignature(prefix);
        if(!signature){
          throw new AppError("Invalid Token",403);
  }
  const {user,decoded}=await decodedTokenAndFetchUser(token,signature)
  const socketIds= connectionSockets.get(user._id.toString())||[]
  socketIds.push(socket.id)
  connectionSockets.set(user._id.toString(),socketIds)


  socket.data.user=user
  socket.decoded=decoded
        next()
    } catch (error:any) {
        next(error)
    }
 })
const chatGateway:ChatGateway= new ChatGateway()
 io.on("connection",(socket:SocketWithUser)=>{

    chatGateway.register(socket,io)
    function removeSocket(){
        let remainingTabs=connectionSockets?.get(socket?.user?._id?.toString()||"")?.filter((tab)=>{
            return tab !== socket.id
        })
        if(remainingTabs?.length){
            connectionSockets.set(socket?.user?._id?.toString()!,remainingTabs)
        }else{
            connectionSockets.delete(socket.user?._id?.toString()!)
        }
        io.emit("userDisconnected",{userId:socket.user?._id?.toString()!})
    }

    socket.on("disconnect",()=>{
        removeSocket()
    })
    
 })

 io.of("/admin").on("connection",(socket)=>{
    console.log("admin connected");
    
 })
}