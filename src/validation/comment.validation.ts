import z from "zod"
import { generalRules } from "../utils/generalRules"
import { OnModelEnum } from "../DB/model/comment.model";


export const createCommentSchema = {
    params: z.strictObject({
      postId: generalRules.id,
      commentId:generalRules.id.optional()
    }),
    body: z.strictObject({
      content: z.string().min(1).max(20000).optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z
        .array(generalRules.id)
        .optional()
        .refine(
          (data) => !data || new Set(data).size === data.length,
          { message: "Tags must be unique" }
        ),
        onModel: z.enum(OnModelEnum),
    }).superRefine((data, ctx) => {
      if (!data.attachments?.length && !data.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Either content or attachments must be provided",
        });
      }
    }),
  };
export const updateCommentSchema = {
    params: z.strictObject({
      postId: generalRules.id,
      commentId:generalRules.id.optional()
    }),
    body: z.strictObject({
      content: z.string().min(1).max(20000).optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z
        .array(generalRules.id)
        .optional()
        .refine(
          (data) => !data || new Set(data).size === data.length,
          { message: "Tags must be unique" }
        ),
    }).superRefine((data, ctx) => {
      if (!data.attachments?.length && !data.content) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Either content or attachments must be provided",
        });
      }
    }),
  };

export const freezeCommentSchema = {
    params: z.strictObject({
      postId: generalRules.id,
      commentId:generalRules.id
    }),
  };
export const unfreezeCommentSchema = {
    params: z.strictObject({
      postId: generalRules.id,
      commentId:generalRules.id
    }),
  };
export const deleteCommentSchema = {
    params: z.strictObject({
      postId: generalRules.id,
      commentId:generalRules.id
    }),
  };
  


// export type createCommentType=z.infer<typeof createCommentSchema.body>