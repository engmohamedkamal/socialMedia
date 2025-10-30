import {resolve}from 'path' 
import {config }from 'dotenv'
config({path:resolve('./config/.env')})
import express, { NextFunction, Request, Response } from 'express'
import cors from "cors"
import helmet from 'helmet'
import {rateLimit} from "express-rate-limit"
import { AppError } from './utils/classError'
import userRouter from './modules/user/user.controller'
import { connectionDB } from './DB/connectionDB'
import { createGetFilePresignedUrl, deleteFile, deleteFiles, getFile, listFile } from './utils/s3.config'
import {pipeline} from 'node:stream'
import {promisify} from 'node:util'
import { ListObjectsV2CommandOutput } from '@aws-sdk/client-s3'
import postRouter from './modules/post/post.controller'
import commentRouter from './modules/comment/comment.controller'
import { initializationIo } from './modules/gateway/gateway'
import chatRouter from './modules/chat/chat.controller'
import { createHandler } from 'graphql-http/lib/use/express'
import {  } from './DB/model/user.model'
import { schemaGQL } from './modules/graphQl/schema.gql'
import { authentication } from './middlewares/Authentication'

const writePipeLine=promisify(pipeline)
const app:express.Application = express()
const port:string|number = process.env.PORT || 5000
const limiter=rateLimit({
    windowMs:1*60*1000,
    limit:5,
    message:{
        error:"try again later......"
    },
    statusCode:429,
    legacyHeaders:false
})


  


const bootstarb=async()=>{

app.use(cors())
app.use(helmet())
app.use(limiter)
app.use(express.json())




app.all(`graphql`,createHandler({schema:schemaGQL,context:(req)=>({req})}))



app.get("/upload/pre-signed/*path",async(req:Request,res:Response,next:NextFunction)=>{
    const {path}=req.params as unknown as {path:string[]}
    const {downloadName}=req.query as unknown as {downloadName:string}
    const Key=path.join("/")
    const url= await createGetFilePresignedUrl({
        Key,
        downloadName:downloadName||undefined
    })
    return res.status(200).json({message:"success",url})
})

app.get("/upload/delete/*path",async(req:Request,res:Response,next:NextFunction)=>{
    const {path}=req.params as unknown as {path:string[]}
    const Key=path.join("/")
    const result= await deleteFile({
        Key,
    })
    return res.status(200).json({message:"success",result})
})

app.get("/upload/delete/",async(req:Request,res:Response,next:NextFunction)=>{
    // const {path}=req.params as unknown as {path:string[]}
    // const Key=path.join("/")
    const result= await deleteFiles({
        urls:[
            "Social Media App/users/68d3765f1d1d2368a2586d8e/eeb3cbc5-4160-449c-9635-843c03caff7f_77777.png",
            "Social Media App/users/68d3765f1d1d2368a2586d8e/418ba185-035e-4b24-9cc4-257ec1b5e97c_nohat_upscaled_x4_6ed7f4dd297ae98.jpg"
        ]
    })
    return res.status(200).json({message:"success",result})
})
app.get("/upload/",async(req:Request,res:Response,next:NextFunction)=>{
    let result= await listFile({
        path:"users"
    })
     result =result?.Contents?.map((item)=>item.Key) as unknown as ListObjectsV2CommandOutput
     await deleteFiles({
        urls:result as unknown as string[],
        Quiet:true
     })
    return res.status(200).json({message:"success",result})
})

app.get("/upload/*path",async(req:Request,res:Response,next:NextFunction)=>{
    const {path}=req.params as unknown as {path:string[]}
    const {downloadName}=req.query as unknown as {downloadName:string}
    const Key=path.join("/")
    const result= await getFile({
        Key
    })
    const stream=result?.Body as unknown as NodeJS.ReadableStream

    res.setHeader("Content-Type",result?.ContentType!)
    if(downloadName){
    res.setHeader("Content-Disposition",`attachment; filename=${downloadName||path.join("/").split("/").pop()}`)
    }
    await writePipeLine(stream,res)
})



app.use("/users",userRouter)
app.use("/posts",postRouter)
app.use("/comments",commentRouter)
app.use("/chat",chatRouter)
await connectionDB()
app.get("/",(req:Request,res:Response,next:NextFunction)=>{
    return res.status(200).json({message:"Welcome to my API"})
})


app.use("{/*demo}",(req:Request,res:Response,next:NextFunction)=>{
    throw new AppError("Invalid URL",404)
})


app.use((err:AppError,req:Request,res:Response,next:NextFunction)=>{
    return res.status(err.statusCode as unknown as number||500).json({error:err.message,stack:err.stack})
})

 const server= app.listen(port, () => console.log(`Example app listening on port ${port}!`))
 
 initializationIo(server)

}

export default bootstarb