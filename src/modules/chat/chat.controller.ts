import { Router } from "express";
import { authentication } from "../../middlewares/Authentication";
import { ChatService } from "./chat.service";
import { fileValidation, multerCloud } from "../../middlewares/Multer";

const chatRouter=Router({mergeParams:true})
const CS = new ChatService()

chatRouter.get("/",authentication(),CS.getChat)
chatRouter.get("/group/:groupId",authentication(),CS.getGroupChat)
chatRouter.post("/group",authentication(),multerCloud({ fileTypes: fileValidation.image}).array("attacment"),CS.createGroupChat)


export default chatRouter