import { Router } from "express";
import PS from "./post.service"
import { Validtion } from "../../middlewares/validation";
import * as PV from "../../validation/post.validation";
import { authentication } from "../../middlewares/Authentication";
import { fileValidation, multerCloud } from "../../middlewares/Multer";
import commentRouter from "../comment/comment.controller";
import { authorization } from "../../middlewares/Role Authorization";
import { RoleType } from "../../DB/model/user.model";


const postRouter=Router()

postRouter.use("/:postId/comments/:commentId/reply",commentRouter)
postRouter.use("/:postId/comments",commentRouter)


postRouter.post("/create-post",authentication(),multerCloud({fileTypes:fileValidation.image}).array("attachments"),Validtion(PV.CreatePostSchema),PS.createPost)
postRouter.patch("/:postId/like",authentication(),Validtion(PV.LikePostSchema),PS.likePost)
postRouter.patch("/:postId",authentication(),Validtion(PV.LikePostSchema),PS.likePost)
postRouter.patch("/update/:postId",authentication(),multerCloud({fileTypes:fileValidation.image}).array("attachments"),Validtion(PV.updatePostSchema),PS.updatePost)
postRouter.get("/",PS.getPosts)
postRouter.patch("/freeze/:postId",authentication(),Validtion(PV.freezePostSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user] }),PS.freezePost)
postRouter.patch("/unfreeze/:postId",authentication(),Validtion(PV.unfreezePostSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user] }),PS.unfreezePost)
postRouter.delete("/delete/:postId",authentication(),Validtion(PV.deletePostSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user] }),PS.hardDeletePost)
postRouter.get("/get/:postId",authentication(),Validtion(PV.getPostWithCommentsSchema),authorization({ accessRoles: [RoleType.admin, RoleType.user] }),PS.getPostWithComments)



export default postRouter