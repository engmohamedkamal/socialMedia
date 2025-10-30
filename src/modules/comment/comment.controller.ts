import { Router } from "express"
import  CS from "./comment.service";
import * as CV from "../../validation/comment.validation";
import { authentication } from "../../middlewares/Authentication";
import { Validtion } from "../../middlewares/validation";
import { fileValidation, multerCloud } from "../../middlewares/Multer";
import { authorization } from "../../middlewares/Role Authorization";
import { RoleType } from "../../DB/model/user.model";


const commentRouter=Router({mergeParams:true})

commentRouter.get("/:commentId/get-comment-with-reply",authentication(),authorization({ accessRoles: [RoleType.admin, RoleType.user,RoleType.superAdmin] }),CS.getCommentsWithReply)
commentRouter.post("/",authentication(),multerCloud({fileTypes:fileValidation.image}).array("attachments",2),Validtion(CV.createCommentSchema),CS.createComment)
commentRouter.patch("/:commentId/update",authentication(),multerCloud({fileTypes:fileValidation.image}).array("attachments",2),Validtion(CV.updateCommentSchema),CS.updateComment)
commentRouter.patch("/:commentId/freeze",authentication(),Validtion(CV.freezeCommentSchema),CS.freezeComment)
commentRouter.patch("/:commentId/unfreeze",authentication(),Validtion(CV.unfreezeCommentSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user,RoleType.superAdmin] }),CS.unfreezeComment)
commentRouter.delete("/:commentId/delete",authentication(),Validtion(CV.deleteCommentSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user,RoleType.superAdmin] }),CS.deleteComment)

export default commentRouter