
import  { NextFunction, Request, Response } from 'express'
import { ZodType } from 'zod'
import { AppError } from '../utils/classError'
import { GraphQLError } from 'graphql'

type ReqType= keyof Request
type SchemaType=Partial<Record<ReqType,ZodType>>

export const Validtion=(schema:SchemaType)=>{
    return (req:Request,res:Response,next:NextFunction)=>{
        const validtionsErrors=[]
for (const key of Object.keys(schema)as ReqType[]){
    if(!schema[key]) continue
    if(req.file){
        req.body.attachments=req.file
    }
    if(req.files){
        req.body.attachments=req.files
    }
    const result=schema[key].safeParse(req[key])
    if(!result?.success){
     validtionsErrors.push(result.error)
    }
}
if(validtionsErrors.length){
    throw new AppError(validtionsErrors,400)
}
next()
    }
}

export const ValidtionGQL=async (schema:ZodType,args:any)=>{
        const validtionsErrors=[]
        
    const result=schema.safeParse(args)
    if(!result?.success){
     validtionsErrors.push(result.error)
    }
    if(validtionsErrors.length){
        throw new GraphQLError("validation error",{extensions:{stastu:400}})
    }
}


