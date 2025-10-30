import { Socket } from "socket.io"
import { IUser } from "../../DB/model/user.model"
import { HydratedDocument } from "mongoose"
import { JwtPayload } from "jsonwebtoken"

export interface SocketWithUser extends Socket{
    user?:Partial<HydratedDocument<IUser>>
    decoded?:JwtPayload
}