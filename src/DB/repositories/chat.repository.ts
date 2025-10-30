import { Model } from "mongoose";
import { IChat } from "../model/chat.mode";
import { DBRepository } from "./db.repository"



export class ChatRepository extends DBRepository<IChat>{
    constructor(protected override model:Model<IChat>){
        super(model)
    }
    
}