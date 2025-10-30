 import z from "zod"
import { GenderType } from "../DB/model/user.model"
import e from "express"
import { Types } from "mongoose"
import { generalRules } from "../utils/generalRules"

export enum LogoutFlag{
    allDevices="allDevices",
    currentDevice="currentDevice"
}

export const getOneUserSchema=z.strictObject({
    id:generalRules.id
}).required()

export const signInSchema={
    body:z.strictObject({
            email:z.string().email(),
            password:z.string().min(6).max(30).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
        }).required()
   }

export const signUpSchema={
    body:signInSchema.body.extend({
            userName:z.string().min(3).max(30).trim(),
            cPassword:z.string(),
            age:z.number().min(18).max(80),
            address:z.string(),
            phone:z.string(),
            gender:z.enum([GenderType.male,GenderType.female])
        }).required().refine((data)=>data.password===data.cPassword,{error:"Password don't match",path:['cPassword']})
   }
export const confirmEmailSchema={
    body:z.strictObject({
            email:z.string().email(),
            otp:z.string().regex(/^\d{6}$/)
        }).required()
   }


export const logoutSchema={
    body:z.strictObject({
        flag:z.enum(LogoutFlag)
        }).required()
   }
export const forgetPasswordSchema={
    body:z.strictObject({
            email:z.string().email()
        }).required()
   }
   export const resetPasswordSchema={
    body:z.strictObject({
            email:z.string().email(),
            otp:z.string().regex(/^\d{6}$/),
            newPassword:z.string().min(6).max(30).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
            cNewPassword:z.string()
        }).required().refine((data)=>data.newPassword===data.cNewPassword,{error:"Password don't match",path:['cNewPassword']})
   }
   export const freezeAccountSchema={
    params:z.strictObject({
        userId:z.string().optional()
        }).required().refine((value)=>{
            return value?.userId?Types.ObjectId.isValid(value.userId):true
        })
   }


   export const loginWithGoogleSchema={
    body:z.strictObject({
            tokenId:z.string()
        }).required()
   }

   
   export const changePasswordSchema={
    body:z.strictObject({
            oldPassword:z.string().min(6).max(30).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/).trim(),
            newPassword:z.string().min(6).max(30).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/).trim(),
            cNewPassword:z.string().trim()
        }).required().refine((data)=>data.newPassword===data.cNewPassword,{error:"Password don't match",path:['cNewPassword']})
   }
   
   export const updateProfileSchema={
    body:z.object({
        userName:z.string().min(3).max(30).trim().optional(),
        age:z.number().min(18).max(80).optional(),
        address:z.string().trim().optional(),
        phone:z.string().trim().optional(),
        gender:z.enum([GenderType.male,GenderType.female]).optional(),
    }).partial()
}

export const enable2FASchema={
    body:z.strictObject({}).optional()
}

export const verify2FASchema={
    body:z.strictObject({
        otp:z.string().regex(/^\d{6}$/)
    }).required()
}

export const disable2FASchema={
    body:z.strictObject({}).optional()
}

export const refuseFriendRequestSchema={
    params:z.strictObject({
        requestId:z.string().optional()
        }).required().refine((value)=>{
            return value?.requestId?Types.ObjectId.isValid(value.requestId):true
        })
   }
export const cancelFriendRequestSchema={
    params:z.strictObject({
        requestId:z.string().optional()
        }).required().refine((value)=>{
            return value?.requestId?Types.ObjectId.isValid(value.requestId):true
        })
   }
export const unFriendSchema={
    params:z.strictObject({
        userId:z.string().optional()
        }).required().refine((value)=>{
            return value?.userId?Types.ObjectId.isValid(value.userId):true
        })
   }


export type verify2FASchemaType=z.infer<typeof verify2FASchema.body>

   export type signUpSchemaType=z.infer<typeof signUpSchema.body>
   export type signInSchemaType=z.infer<typeof signInSchema.body>
   export type confirmEmailType=z.infer<typeof confirmEmailSchema.body>
   export type logoutSchemaType=z.infer<typeof logoutSchema.body>
   export type forgetPasswordType=z.infer<typeof forgetPasswordSchema.body>
   export type resetPasswordType=z.infer<typeof resetPasswordSchema.body>
   export type loginWithGoogleType=z.infer<typeof loginWithGoogleSchema.body>
   export type freezeAccountType=z.infer<typeof freezeAccountSchema.params>
   export type changePasswordType=z.infer<typeof changePasswordSchema.body>
   export type updateProfileType=z.infer<typeof updateProfileSchema.body>

