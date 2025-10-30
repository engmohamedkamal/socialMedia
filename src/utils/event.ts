import { EventEmitter } from "events";
import { generateOtp, sendEmail } from "../service/sendEmail";
import { emailTemplate } from "../service/email.temp";
import { deleteFile, getFile } from "./s3.config";
import { AppError } from "./classError";
import { UserRepository } from "../DB/repositories/user.repository";
import { userModel } from "../DB/model/user.model";


export const eventEmitter=new EventEmitter()


 eventEmitter.on("ConfirmEmail",async(data)=>{
        const {email,otp}=data
              await sendEmail({
                to:email,
                subject:"Welcome to Social Media App",
                html:emailTemplate(otp as unknown as string,"Email Confirmation")
              })
    })

    eventEmitter.on("ForgotPassword",async(data)=>{
        const {email,otp}=data
              await sendEmail({
                to:email,
                subject:"Reset Your Password",
                html:emailTemplate(otp as unknown as string,"Reset Password")
              })
    })
    eventEmitter.on("restPassword",async(data)=>{
        const {email,newPassword}=data
              await sendEmail({
                to:email,
                subject:"Password Changed Successfully",
                html:`<h1>Your Password Changed Successfully</h1> 
                <p>Your new password is : ${newPassword}</p>`
              })
    })

    eventEmitter.on("UploadProfileImages",async(data)=>{
      const {userId,oldKey,Key,expiresIn}=data
      const  _userModel=new UserRepository(userModel)
      setTimeout(async()=>{
        try {
        await getFile({Key})
            await _userModel.findOneAndUpdate({_id:userId},{
                $unset:{tempProfileImage:""}
              })
              if(oldKey){
                await deleteFile({Key:oldKey})
              }
        } catch (error:any) {
          if(error?.Code=="NoSuchKey"){
            if(!oldKey){
              await _userModel.findOneAndUpdate({_id:userId},{
                $unset:{profileImage:""}
              })
            }else{
                await _userModel.findOneAndUpdate({_id:userId},{
                $set:{profileImage:oldKey},$unset:{tempProfileImage:""}
              })
            }
          }
                }
      },expiresIn*1000)
    })