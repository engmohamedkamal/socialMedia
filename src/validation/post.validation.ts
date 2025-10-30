import z from "zod";
import { AllowCommentEnum, AvailabilityEnum } from "../DB/model/post.model";
import { generalRules } from "../utils/generalRules";
import { Types } from "mongoose";


export enum ActionEnum{
    like="like",
    unlike="unlike"
}

export const CreatePostSchema = {
    body: z.strictObject({
        content: z.string().min(1).max(20000),
        attachments: z.array(generalRules.file).optional(),
        assetFolderId: z.string().optional(),
        createdBy: z.string().uuid().optional(),
        tags: z.array(generalRules.id).optional().refine((data) => {
            return new Set(data).size === data?.length
        }, { message: "Tags must be unique" }),
        allowComment: z.enum(AllowCommentEnum).default(AllowCommentEnum.allow).optional(),
        availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public).optional(),
    }).superRefine((data, ctx) => {
        if (!data.attachments?.length && !data.content) {
            ctx.addIssue({
                code: "custom",
                path: ["content"],
                message: "Either content or attachments must be provided"
            })
        }
    })
}


export const LikePostSchema={
    params:z.object({
        postId:generalRules.id
    }),
    query:z.object({
        action:z.enum(ActionEnum).default(ActionEnum.like)
    })
}

export const updatePostSchema = {
    body: z.strictObject({
        content: z.string().min(1).max(20000).optional(),
        attachments: z.array(generalRules.file).optional(),
        assetFolderId: z.string().optional(),
        createdBy: z.string().uuid().optional(),
        tags: z.array(generalRules.id).optional().refine((data) => {
            if(!data) return true
            return new Set(data).size === data?.length
        }, { message: "Tags must be unique" }),
        allowComment: z.enum(AllowCommentEnum).default(AllowCommentEnum.allow).optional(),
        availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public).optional(),
    }).superRefine((data, ctx) => {
        if (!Object.values(data).length) {
            ctx.addIssue({
                code: "custom",
                message: "empty field"
            })
        }
    })
}

export const freezePostSchema={
    params:z.strictObject({
        postId:z.string().optional()
        }).required().refine((value)=>{
            return value?.postId?Types.ObjectId.isValid(value.postId):true
        })
   }
export const unfreezePostSchema={
    params:z.strictObject({
        postId:z.string().optional()
        }).required().refine((value)=>{
            return value?.postId?Types.ObjectId.isValid(value.postId):true
        })
   }
export const deletePostSchema={
    params:z.strictObject({
        postId:z.string().optional()
        }).required().refine((value)=>{
            return value?.postId?Types.ObjectId.isValid(value.postId):true
        })
   }
   
export const getPostWithCommentsSchema={
    params:z.strictObject({
        postId:z.string().optional()
        }).required().refine((value)=>{
            return value?.postId?Types.ObjectId.isValid(value.postId):true
        })
   }


export type LikePostType=z.infer<typeof LikePostSchema.params>
export type LikePostTypeQuery=z.infer<typeof LikePostSchema.query>
export type freezePostType=z.infer<typeof freezePostSchema.params>
export type unfreezePostType=z.infer<typeof unfreezePostSchema.params>
export type deletePostType=z.infer<typeof deletePostSchema.params>
export type getPostWithCommentsType=z.infer<typeof getPostWithCommentsSchema.params>

