import { Router } from "express";
import  US from "./user.service";
import { Validtion } from "../../middlewares/validation";
import * as UV from "../../validation/user.validation";
import { authentication } from "../../middlewares/Authentication";
import { TokenType } from "../../utils/genrateToken";
import { fileValidation, multerCloud, storageEnum } from "../../middlewares/Multer";
import { authorization } from "../../middlewares/Role Authorization";
import { RoleType } from "../../DB/model/user.model";
import chatRouter from "../chat/chat.controller";

const userRouter = Router();

userRouter.use("/:userId/chat",chatRouter)

//get
userRouter.get("/getProfile",authentication(),US.getProfile) 
userRouter.get("/refreshToken",authentication(TokenType.refreshToken),US.refrestToken) 
userRouter.get("/dashboard", authentication(TokenType.accessToken),authorization({accessRoles:[RoleType.admin,RoleType.superAdmin]}),US.dashboard)


//post
userRouter.post("/signUp",Validtion(UV.signUpSchema),US.SignUp) 
userRouter.post("/confirmEmail",Validtion(UV.confirmEmailSchema),US.confirmEmail) 
userRouter.post("/signIn",Validtion(UV.signInSchema),US.SignIn) 
userRouter.post("/logout",authentication(),Validtion(UV.logoutSchema),US.logout) 
userRouter.post("loginWithGoogle",Validtion(UV.loginWithGoogleSchema),US.loginWithGoogle)
userRouter.post("/upload",authentication(), multerCloud({ fileTypes: fileValidation.image,storageType:storageEnum.disk}).array("files"),US.uploadImage)
userRouter.post("/2fa/enable", authentication(), Validtion(UV.enable2FASchema), US.enable2FA)
userRouter.post("/2fa/verify", authentication(), Validtion(UV.verify2FASchema), US.verify2FA)
userRouter.post("/2fa/disable", authentication(), Validtion(UV.disable2FASchema), US.disable2FA)
userRouter.post("/blocked-friends/:userId",authentication(TokenType.accessToken),US.blockedFriends)
userRouter.post("/unblocked-friends/:userId",authentication(TokenType.accessToken),US.unblockedFriends)
userRouter.post("/send-friend-request/:userId",authentication(TokenType.accessToken),US.sendFriendRequest)



//patch
userRouter.patch("/unfreeze/:userId",authentication(TokenType.accessToken),authorization({accessRoles:[RoleType.admin,RoleType.user,RoleType.superAdmin]}),US.unfreezeAccount)
userRouter.patch("/update-profile", authentication(), Validtion(UV.updateProfileSchema), US.updateProfile);
userRouter.patch("/change-password", authentication(), Validtion(UV.changePasswordSchema), US.changePassword);
userRouter.patch("/forgetPassword",Validtion(UV.forgetPasswordSchema),US.forgetPassword) 
userRouter.patch("/resetPassword",Validtion(UV.resetPasswordSchema),US.resetPassword)
userRouter.patch("/update-role/:userId",authentication(TokenType.accessToken),authorization({accessRoles:[RoleType.admin,RoleType.superAdmin]}),US.updateRole)
userRouter.patch("/accept-friend-request/:requestId",authentication(TokenType.accessToken),US.acceptFriendRequest)
userRouter.patch("/freeze{/:userId}",authentication(TokenType.accessToken),authorization({accessRoles:[RoleType.admin,RoleType.user,RoleType.superAdmin]}),Validtion(UV.freezeAccountSchema),US.freezeAccount)
userRouter.patch("/unfriend/:userId",authentication(TokenType.accessToken),Validtion(UV.unFriendSchema),US.unFriend)


//delete
userRouter.delete("/refuse-friend-request/:requestId",authentication(TokenType.accessToken),Validtion(UV.refuseFriendRequestSchema),US.refuseFriendRequest)
userRouter.delete("/cancel-friend-request/:requestId",authentication(TokenType.accessToken),Validtion(UV.cancelFriendRequestSchema),US.cancelFriendRequest)












export default userRouter;