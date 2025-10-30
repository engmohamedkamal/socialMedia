import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/classError";
import {  RoleType, userModel, userProvider } from "../../DB/model/user.model";
import { changePasswordType, confirmEmailType, forgetPasswordType, freezeAccountType, getOneUserSchema, loginWithGoogleType, LogoutFlag, logoutSchemaType, resetPasswordType, signInSchemaType, signUpSchemaType, updateProfileType } from "../../validation/user.validation";
import { UserRepository } from "../../DB/repositories/user.repository";
import { Compare, hashData } from "../../utils/hash";
import { GenerateToken } from "../../utils/genrateToken";
import { eventEmitter } from "../../utils/event";
import { v4 as uuidv4 } from 'uuid';
import { RevokeTokenRepository } from "../../DB/repositories/revokeToken.repository";
import revokeTokenModel from "../../DB/model/revokeToken.model";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { createPresignedUrl, uploadFile, uploadFiles, uploadLargeFile } from "../../utils/s3.config";
import { sendEmail, generateOtp } from "../../service/sendEmail";
import { PostRepository } from "../../DB/repositories/post.repository";
import postModel from "../../DB/model/post.model";
import { friendRequestRepository } from "../../DB/repositories/friendRequest.repository";
import friendRequestModel from "../../DB/model/friendRequest";
import { Types } from "mongoose";
import { GraphQLError } from "graphql";
import { authenticationGraphQL } from "../../middlewares/Authentication";
import { authorizationGQL } from "../../middlewares/Role Authorization";
import { ValidtionGQL } from "../../middlewares/validation";





class UserService{

  private _userModel=new UserRepository(userModel)
  private _revokeToken=new RevokeTokenRepository(revokeTokenModel)
  private _postModel=new PostRepository(postModel)
  private _friendRequestModel=new friendRequestRepository(friendRequestModel)

  constructor(){
  }

  SignUp = async (req: Request, res: Response, next: NextFunction) => {
    let { userName, email, password, cPassword, age, address, phone, gender }: signUpSchemaType = req.body
    if (await this._userModel.findOne({ email })) {
      throw new AppError("Email already exists", 400)
    }
    if (password !== cPassword) {
      throw new AppError("Passwords do not match", 400)
    }
    const otp = await generateOtp()
    const hashOtp = await hashData(String(otp))
    const hash = await hashData(password)
    const user = await this._userModel.createOneUser({ userName, email, password: hash, otp: hashOtp, age, address, phone, gender })

    eventEmitter.emit("ConfirmEmail", { email, otp })
    return res.status(201).json({ message: "successfully signed up", user })
  }

  confirmEmail=async(req:Request,res:Response,next:NextFunction)=>{
        const {email,otp}:confirmEmailType=req.body
      const user= await this._userModel.findOne({email,confirmed:{$exists:false}})
      if (!user){
       throw new AppError("In-valid email Or Email Already Confirmed",404)
      }
      if (!await Compare(otp,user?.otp as unknown as string)){
       throw new AppError("Invalid Otp",409)
      }
     await this._userModel.updateOne({email:user?.email},{confirmed:true,$unset:{otp:""}})
    return res.status(200).json({message:"Email confirmed successfully"})
}

  SignIn=async(req:Request,res:Response,next:NextFunction)=>{
    const {email,password}:signInSchemaType=req.body
         const user= await this._userModel.findOne({email,confirmed:true, provider:userProvider.system})
      if (!user){
       throw new AppError("Email Not Exist",404)
      }
      if (!await Compare(password,user?.password as unknown as string)){
       throw new AppError("Password Is Wrong",404)
      }
      if(user.twoFactorEnabled){
        const otp = await generateOtp()
        const hashOtp = await hashData(String(otp))
        await this._userModel.updateOne({_id:user._id},{otp:hashOtp})
        await sendEmail({to:user.email,subject:"Your login OTP",text:`Your OTP is ${otp}`})
        return res.status(200).json({message:"OTP sent to email", requires2FA:true})
      }
      const jwtid=uuidv4()
       const access_token = await GenerateToken({
  payload: { id: user._id, email: user.email },
  SIGNATURE: user.role === RoleType.user 
    ? process.env.ACCESS_TOKEN_USER!
    : process.env.ACCESS_TOKEN_ADMIN!,
  options: { expiresIn: "1h" ,jwtid}
});

    const refresh_token=await GenerateToken({  payload: { id: user._id, email: user.email },
  SIGNATURE: user.role === RoleType.user
    ? process.env.REFRESH_TOKEN_USER!
    : process.env.REFRESH_TOKEN_ADMIN!,
  options: { expiresIn: "1y",jwtid}
}) 
    return res.status(200).json({message:"successfully signed in",access_token,refresh_token})
}
  enable2FA=async(req:Request,res:Response,next:NextFunction)=>{
    const userId=req.user?._id
    if(!userId) throw new AppError("Unauthorized",401)
    const otp = await generateOtp()
    const hashOtp = await hashData(String(otp))
    await this._userModel.updateOne({_id:userId},{otp:hashOtp})
    await sendEmail({to:req.user?.email!,subject:"Enable 2FA OTP",text:`Your OTP is ${otp}`})
    return res.status(200).json({message:"OTP sent to email"})
  }

  verify2FA=async(req:Request,res:Response,next:NextFunction)=>{
    const {otp} = req.body
    const user= await this._userModel.findOne({_id:req.user?._id})
    if(!user) throw new AppError("User not found",404)
    if (!await Compare(otp,user?.otp as unknown as string)){
      throw new AppError("Invalid Otp",409)
    }
    await this._userModel.updateOne({_id:user._id},{twoFactorEnabled:true,$unset:{otp:""}})
    return res.status(200).json({message:"2FA enabled"})
  }

  disable2FA=async(req:Request,res:Response,next:NextFunction)=>{
    const userId=req.user?._id
    if(!userId) throw new AppError("Unauthorized",401)
    await this._userModel.updateOne({_id:userId},{twoFactorEnabled:false,$unset:{otp:""}})
    return res.status(200).json({message:"2FA disabled"})
  }

getProfile=async(req:Request,res:Response,next:NextFunction)=>{
  const user = await this._userModel.find({
    filter:{
      participants:{$in:[req.user?._id]},
      group:{$exists:true}
    }
  })

    return res.status(200).json({message:"Success",user})
}

  logout=async(req:Request,res:Response,next:NextFunction)=>{
    const {flag}:logoutSchemaType=req.body
    if(flag=== LogoutFlag?.allDevices){
      await this._userModel.updateOne({_id:req.user?._id},{changeCredentials:new Date()})
          return res.status(200).json({message:"Success logout from all devices"})

}
await this._revokeToken.create({
  tokenId:req.decoded?.jti!,
  userId:req.user?._id!,
  expireAt:new Date (req.decoded?.exp!*1000)
})
  return res.status(200).json({message:"Success logout from current device"})
}
  refrestToken=async(req:Request,res:Response,next:NextFunction)=>{
      const jwtid=uuidv4()
       const access_token = await GenerateToken({
  payload: { id: req.user?._id, email:req?.user?.email },
  SIGNATURE: req?.user?.role === RoleType.user 
    ? process.env.ACCESS_TOKEN_USER!
    : process.env.ACCESS_TOKEN_ADMIN!,
  options: { expiresIn: "1h" ,jwtid}
});

    const refresh_token=await GenerateToken({  payload: { id:req.user?._id, email:req?.user?.email },
  SIGNATURE: req?.user?.role === RoleType.user
    ? process.env.REFRESH_TOKEN_USER!
    : process.env.REFRESH_TOKEN_ADMIN!,
  options: { expiresIn: "1y",jwtid}
}) 
await this._revokeToken.create({
  tokenId:req.decoded?.jti!,
  userId:req.user?._id!,
  expireAt:new Date (req.decoded?.exp!*1000)
})
    return res.status(200).json({message:"success",access_token,refresh_token})
}
loginWithGoogle=async(req:Request,res:Response,next:NextFunction)=>{
    const {tokenId}:loginWithGoogleType=req.body
const client = new OAuth2Client();
async function verify() {
    const ticket = await client.verifyIdToken({
        idToken: tokenId!,
        audience: process.env.WEB_CLIENT_ID!, 
    });
    
    const payload = ticket.getPayload();
    return payload
};
const {email,email_verified,picture,name}=await verify() as TokenPayload
  let user= await this._userModel.findOne({email})
    if(!user){
      user=await this._userModel.create({
        userName:name!,
        email:email!,
        confirmed:email_verified!,
        image:picture!,
        password:uuidv4()!,
        provider:userProvider.google
      })
    }
    if(user.provider!==userProvider.system){
       throw new AppError(`You have account with us using ${user.provider} provider`,400)
    }
} 

 forgetPassword=async(req:Request,res:Response,next:NextFunction)=>{
  const {email}:forgetPasswordType=req.body
  const user= await this._userModel.findOne({email,confirmed:true})
  if (!user){
   throw new AppError("Email Not Exist",404)
  }
  const otp= await generateOtp()
  const hashOtp=await hashData(String(otp))
 await this._userModel.updateOne({email},{otp:hashOtp})
eventEmitter.emit("ForgotPassword",{email,otp})
  return res.status(200).json({message:"Please check your email"})
}

resetPassword=async(req:Request,res:Response,next:NextFunction)=>{
  const {email,otp,newPassword,cNewPassword}:resetPasswordType=req.body
  const user= await this._userModel.findOne({email,otp:{$exists:true}})
  if (!user){
   throw new AppError("Email Not Exist",404)
  }
  if (!await Compare(otp,user?.otp!)){
   throw new AppError("Invalid Otp",409)
  }
  const hash=await hashData(newPassword)
 await this._userModel.updateOne({email},{password:hash,$unset:{otp:""}})
  return res.status(200).json({message:"Password changed successfully"})
}
uploadImage=async(req:Request,res:Response,next:NextFunction)=>{


  const {originalname,ContentType}=req.body
  const {url,Key}=await createPresignedUrl({
    originalname,
    ContentType,
    path:`users/${req.user?._id}`
  })
  const user= await this._userModel.findOneAndUpdate({id:req.user?._id},
    {
      profileImage:Key,
      tempProfileImage:req.user?.profileImage
    }
  )
  if(!user){
    throw new AppError("user not found",404)
  }  

  eventEmitter.emit("UploadProfileImages",{userId:req.user?._id,oldKey:req.user?.profileImage,Key,expiresIn:60*60})
  
  res.status(200).json({message:"Success",url,user})
}

freezeAccount=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}:freezeAccountType=req.params as freezeAccountType
  if (!userId&& req.user?.role!==RoleType.admin){
   throw new AppError("you cant freeze the account",404)
  }
  const user= await this._userModel.findOneAndUpdate({_id:userId||req.user?._id,deletedAt:{$exists:false},isFrozen:false},{
    deletedAt:new Date(),
    deletedBy:req.user?._id,
    changeCredentials:new Date(),
    isFrozen:true
  })
 if (!user) {
  throw new AppError("User not found or already frozen/deleted", 404);
}
  return res.status(200).json({message:"Freezed Done"})
}

unfreezeAccount=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params 

  const user= await this._userModel.findOneAndUpdate({_id:userId,deletedAt:{$exists:true},isFrozen:true},{
    $unset:{deletedAt:"",deletedBy:""},
    restoredAT:new Date(),
    restoredBy:req.user?._id,
    isFrozen:false
  })
   if (!user){
   throw new AppError("user not found",404)
  }
  return res.status(200).json({message:"unFreezed Done"})
}

changePassword = async (req: Request, res: Response, next: NextFunction) => {
  const { oldPassword, newPassword, cNewPassword }: changePasswordType = req.body
  if (newPassword !== cNewPassword) {
    throw new AppError("Passwords do not match", 400);
  }
  const user = await this._userModel.findOne({ _id: req.user?._id })
  if (!user) {
    throw new AppError("In-valid user", 404)
  }
  if (!await Compare(oldPassword, user.password)) {
    throw new AppError("Invalid old password", 400)
  }
  const hash = await hashData(newPassword)
  await this._userModel.updateOne({ _id: req.user?._id }, { password: hash, changeCredentials: new Date() })
  return res.status(200).json({ message: "Password changed successfully" })
}

updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  const { userName, age, address, phone, gender }: updateProfileType = req.body
  const userId = req.user?._id;
  if (!userId) {
    throw new AppError("User ID not found in request", 400);
  }
  const user = await this._userModel.findOne({ _id: userId })
  if (!user) {
    throw new AppError("User Not Found", 404)
  }
  await this._userModel.updateOne({ _id: userId }, { userName, age, address, phone, gender })
  eventEmitter.emit("updateProfile", { email: user.email });
  const { password: _, ...safeUser } = user.toObject()
  return res.status(200).json({ message: "success", user: safeUser })
}

blockedFriends=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params 
  if (userId === String(req.user?._id)) {
    throw new AppError("You cannot block yourself", 400);
  }
  const user= await this._userModel.findOne({_id:req.user?._id})
  if(!user){
    throw new AppError("User Not Found",404)
  }
  const alreadyBlocked =
  await this._userModel.findOne({ _id: req.user?._id, blockedFriends: userId }) ||
  await this._userModel.findOne({ _id: userId, blockedFriends: req.user?._id });
if (alreadyBlocked) {
  throw new AppError("User already blocked", 400);
}
  await this._userModel.updateOne({_id:req.user?._id},{ $addToSet: { blockedFriends: userId },$pull: { friends:userId}})
  await this._userModel.updateOne({_id:userId},{ $addToSet: { blockedFriends: req.user?._id },$pull: { friends:req.user?._id}})
  return res.status(200).json({message:"user blocked successfully"})
}

unblockedFriends=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params 
  const user= await this._userModel.findOne({_id:req.user?._id,blockedFriends:userId})
  if(!user){
    throw new AppError("User Not Found",404)
  }
  await this._userModel.updateOne({_id:req.user?._id},
    {$pull:{blockedFriends:userId}}
  )
  return res.status(200).json({message:"user unblocked successfully"})
}

dashboard=async(req:Request,res:Response,next:NextFunction)=>{
  const results= await Promise.allSettled([
    this._userModel.find({filter:{}}),
    this._postModel.find({filter:{}})
  ])
  return res.status(200).json({message:"success",results})
}

updateRole=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params
  const {role:newRole}=req.body
  const denyRoles:RoleType[]=[newRole,RoleType.superAdmin]
  if(req.user?.role===RoleType.admin){
    denyRoles.push(RoleType.admin)
    if(newRole===RoleType.superAdmin){
      denyRoles.push(RoleType.user)
    }
  }
  const user = await this._userModel.findOneAndUpdate({_id:userId,role:{$nin:denyRoles}},{role:newRole})
  if(!user){
    throw new AppError("User Not Found",404)
  }
  return res.status(200).json({message:"success",user})
}

sendFriendRequest=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params

  const user = await this._userModel.findOne({_id:userId})
  if(!user){
    throw new AppError("User Not Found",404)
  }
  if(req.user?._id==userId){
    throw new AppError("you cant send request to yourself ",400)
  }
  const isBlocked = await this._userModel.findOne({
    _id: { $in: [req.user?._id, userId] },
    blockedFriends: { $in: [req.user?._id, userId] }
  });
  if(isBlocked){
    throw new AppError("you cant send request because of block ",400)
  }
  const checkFriendRequest = await this._friendRequestModel.findOne({sentBy:{$in:[req.user?._id,userId]},
    sentTo:{$in:[req.user?._id,userId]}
  })
  if(checkFriendRequest){
    throw new AppError("request already sent",400)
  }
  const friendRequest = await this._friendRequestModel.create({sentBy:req.user?._id as unknown as Types.ObjectId,
    sentTo:userId as unknown as Types.ObjectId})
  if(!friendRequest){
    throw new AppError("Failed to send friend request",500)
  }
  return res.status(200).json({message:"success",friendRequest})
}

acceptFriendRequest=async(req:Request,res:Response,next:NextFunction)=>{
  const {requestId}=req.params

  const checkFriendRequest = await this._friendRequestModel.findOne({_id:requestId,
    sentTo:req.user?._id,
    acceptedAt:{$exists:false}
  })
  if(!checkFriendRequest){
    throw new AppError("Friend request not found or already accepted",404)
  }
  await this._friendRequestModel.updateOne({_id:checkFriendRequest._id},{acceptedAt:new Date()})
  await Promise.all([
    this._userModel.updateOne({ _id: checkFriendRequest.sentBy }, { $addToSet: { friends: checkFriendRequest.sentTo } }),
    this._userModel.updateOne({ _id: checkFriendRequest.sentTo }, { $addToSet: { friends: checkFriendRequest.sentBy } })
  ]);
  await this._friendRequestModel.deleteOne({_id:requestId})
  return res.status(200).json({ message: "accepted" });
}

refuseFriendRequest=async(req:Request,res:Response,next:NextFunction)=>{
  const {requestId}=req.params

  const checkFriendRequest = await this._friendRequestModel.findOne({_id:requestId,
    sentTo:req.user?._id,
    acceptedAt:{$exists:false}
  })
  if(!checkFriendRequest){
    throw new AppError("Friend request not found or already handled",404)
  }
  await this._friendRequestModel.deleteOne({_id:requestId})
  return res.status(200).json({ message: "Friend request refused successfully" })
}

cancelFriendRequest=async(req:Request,res:Response,next:NextFunction)=>{
  const {requestId}=req.params

  const checkFriendRequest = await this._friendRequestModel.findOne({_id:requestId,
    sentBy:req.user?._id,
    acceptedAt:{$exists:false}
  })
  if(!checkFriendRequest){
    throw new AppError("Friend request not found or already handled",404)
  }
  await this._friendRequestModel.deleteOne({_id:requestId})
  return res.status(200).json({ message: "Friend request canceled successfully" })
}

unFriend=async(req:Request,res:Response,next:NextFunction)=>{
  const {userId}=req.params
  if (userId === String(req.user?._id)) {
    throw new AppError("You cannot unfriend yourself", 400);
  }
  const [checkFriends, checkFriends2] = await Promise.all([
    this._userModel.findOne({ _id: req.user?._id, friends: userId }),
    this._userModel.findOne({ _id: userId, friends: req.user?._id }),
  ]);
  if (!checkFriends || !checkFriends2) {
    throw new AppError("You are not friends", 404);
  }
 await Promise.all([
   this._userModel.updateOne({_id:req.user?._id},{$pull:{friends:userId}}),
   this._userModel.updateOne({_id:userId},{$pull: { friends:req.user?._id}})
 ])

  return res.status(200).json({ message: "Unfriend done successfully" })
}





// Graph Ql

getOneUser=async (parent:any,args:any,context:any)=>{
  // const {user}=await authenticationGraphQL(context.req.headers.authorization)
  // if (!user.role) {
  //   throw new GraphQLError("User role not found",{extensions:{code:401}})
  // }
  // await authorizationGQL({accessRoles:[RoleType.admin,RoleType.user],role:user.role})
  await ValidtionGQL(getOneUserSchema,args)

  const user= await this._userModel.findOne({_id:Types.ObjectId.createFromHexString(args.id)})
  if (!user){
   throw new GraphQLError("Email Not Exist",{extensions:{code:404}})
  }
  return user
}

getAllUsers= async ()=>{
  return await this._userModel.find({filter:{}})
}

createUser=async (parent:any,args:any)=>{
  const {fName,lName,email,password,gender,age}=args
  const user= await this._userModel.findOne({email})
  if (user){
   throw new GraphQLError("user exists",{extensions:{code:400}})
  }
  const hash = await hashData(password)
 const newUser = await this._userModel.createOneUser({ fName,lName, email, password: hash, age, gender })
 return newUser
}


}


export default new UserService()
