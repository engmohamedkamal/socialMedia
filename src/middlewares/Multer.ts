import { Request } from "express";
import multer, { FileFilterCallback } from "multer";
import { AppError } from "../utils/classError";
import os from 'os'
import {v4 as uuidv4} from 'uuid'



export const fileValidation={
    image:["image/jpeg","image/jpg","image/png"],
    pdf:["application/pdf"],
    video:["video/mp4","video/mkv"],
    file :["image/jpeg","image/jpg","image/png","application/pdf","video/mp4","video/mkv"]
}

export enum storageEnum{
    disk="disk",
    memory="memory",
    cloud="cloud"
}

export const multerCloud=({
    fileTypes=fileValidation.image,storageType=storageEnum.cloud,maxSize=5}:{fileTypes?:string[],storageType?:storageEnum,maxSize?:number})=>{ 
    const storage=storageType===storageEnum.cloud?multer.memoryStorage():multer.diskStorage({
        destination:os.tmpdir(),
        filename:(req:Request,file:Express.Multer.File,cb)=>{
            cb(null,`${uuidv4()}_${file.originalname}`)
        }
    })
    const fileFilter=(req:Request,file:Express.Multer.File,cb:FileFilterCallback)=>{
        if(fileTypes.includes(file.mimetype)){
            cb(null,true)
        }else{
           return cb(new AppError("Invalid file type",400))
        }
    }
    const upload=multer({storage,limits:{fileSize:maxSize*1024*1024},fileFilter})
    return upload
}