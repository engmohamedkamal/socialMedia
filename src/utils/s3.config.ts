import {DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, ListObjectsV2Command, ObjectCannedACL, PutObjectCommand, S3Client} from "@aws-sdk/client-s3"
import {v4 as uuidv4} from "uuid"
import { storageEnum } from "../middlewares/Multer"
import { createReadStream } from "fs"
import { AppError } from "./classError"
import { Upload } from "@aws-sdk/lib-storage"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"


export const s3Client=()=>{
    return new S3Client({
    region:process.env.AWS_REGION!,
    credentials:{
        accessKeyId:process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY!
    }
})
}

export const uploadFile=async(
    {
    storeType=storageEnum.cloud,
    Bucket=process.env.BUKCET_NAME!,
        path="general",
        ACL="private" as ObjectCannedACL,
        file
    }:{
        storeType?:storageEnum,
        Bucket?:string,
        ACL?:ObjectCannedACL,
        path:string,
        file:Express.Multer.File
    }
):Promise<string>=>{
    const command= new PutObjectCommand({
        Bucket,
        ACL,
        Key:`${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${file.originalname}`,
        Body:storeType===storageEnum.cloud?file.buffer:createReadStream(file.path),
        ContentType:file.mimetype
    })
    await s3Client().send(command)
    if(!command.input.Key) {
        throw new AppError("file not uploaded")
    }
    return command.input.Key
}


export const uploadLargeFile=async({
    storeType=storageEnum.cloud,
    Bucket=process.env.BUKCET_NAME!,
        path="general",
        ACL="private" as ObjectCannedACL,
        file
    }:{
        storeType?:storageEnum,
        Bucket?:string,
        ACL?:ObjectCannedACL,
        path:string,
        file:Express.Multer.File
    }):Promise<string>=>{
    const upload=new Upload({
        client:s3Client(),
        params:{
           Bucket,
        ACL,
        Key:`${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${file.originalname}`,
        Body:storeType===storageEnum.cloud?file.buffer:createReadStream(file.path),
        ContentType:file.mimetype
        }
    })
    upload.on("httpUploadProgress",(progress)=>{
        console.log(progress)
    })
    const {Key}= await upload.done()
        if(!Key) {
        throw new AppError("file not uploaded")
    }
    return Key
}


export const uploadFiles=async(    {
    storeType=storageEnum.cloud,
    Bucket=process.env.BUKCET_NAME!,
        path="general",
        ACL="private" as ObjectCannedACL,
        files,
        useLarge=false
    }:{
        storeType?:storageEnum,
        Bucket?:string,
        ACL?:ObjectCannedACL,
        path:string,
        files:Express.Multer.File[],
        useLarge?:boolean
    })=>{
        let urls:string[]=[]
        if(useLarge===true){
          urls=await Promise.all(files.map(file=>uploadLargeFile({file,path,storeType,Bucket,ACL})))  
        }else{
       urls=await Promise.all(files.map(file=>uploadFile({file,path,storeType,Bucket,ACL})))
        }
 return urls
}



export const createPresignedUrl=async(
    {Bucket=process.env.BUKCET_NAME!,path="general",originalname,ContentType}:{Bucket?:string,originalname:string,ContentType:string,path?:string}
)=>{
    const Key= `${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${originalname}`
    const command=new PutObjectCommand({
        Bucket,
        Key,
        ContentType
    })  
    const url =await getSignedUrl(s3Client(),command,{expiresIn:60*60})
    return {url,Key}
}


export const getFile=async({
    Bucket=process.env.BUKCET_NAME!,
    Key
}:{
    Bucket?:string,
    Key:string
})=>{
    const command=new GetObjectCommand({
        Bucket,
        Key
    })
    return await s3Client().send(command)
}


export const createGetFilePresignedUrl=async({
        Bucket=process.env.BUKCET_NAME!,
    Key,
    expiresIn=60,
    downloadName
}:{
    Bucket?:string,
    Key:string,
    expiresIn?:number,
    downloadName?:string|undefined
})=>{
        const command=new GetObjectCommand({
        Bucket,
        Key,
        ResponseContentDisposition:downloadName?`attachment; filename=${downloadName}`:undefined
    })
    const url = await getSignedUrl(s3Client(),command,{expiresIn})
    return url
}

export const deleteFile=async({
    Bucket=process.env.BUKCET_NAME!,
    Key
}:{
    Bucket?:string,
    Key:string
})=>{
           const command=new DeleteObjectCommand({
        Bucket,
        Key,
    })
    return await s3Client().send(command)
}


export const deleteFiles=async({
    Bucket=process.env.BUKCET_NAME!,
    urls,
    Quiet=false
}:{
    Bucket?:string,
    urls:string[],
    Quiet?:boolean
})=>{
    const command=new DeleteObjectsCommand({
        Bucket,
        Delete:{
            Objects:urls.map((url)=>({Key:url})),
             Quiet
        },
    })
     return await s3Client().send(command)
}


export const listFile=async({
    Bucket=process.env.BUKCET_NAME!,
    path
}:{
    Bucket?:string,
    path?:string
})=>{
    const command= new ListObjectsV2Command({
        Bucket,
        Prefix:`${process.env.APPLICATION_NAME}/${path}`
    })
         return await s3Client().send(command)

}