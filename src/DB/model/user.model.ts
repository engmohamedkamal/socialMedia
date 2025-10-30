import mongoose, { Types } from "mongoose"

export enum GenderType {
    male="male",
    female="female"
}

export enum RoleType {
    user="user",
    admin="admin",
    superAdmin="superAdmin"
}
export enum userProvider{
    system="system",
    google="google"
}



export interface IUser{
    _id:Types.ObjectId,
    fName:string,
    lName:string,
    userName?:string,
    email:string,
    password:string,
    age:number,
    phone?:string,
    address?:string,
    image?:string,
    profileImage?:string,
    tempProfileImage?:string,
    gender:GenderType,
    role?:RoleType,
    provider?:userProvider,
    confirmed?:boolean,
    deletedAt?:Date,
    restoredAT?:Date,
    deletedBy?:Types.ObjectId,
    restoredBy?:Types.ObjectId,
    friends?:Types.ObjectId[],
    blockedFriends?:Types.ObjectId[],
    otp?:string,
    isFrozen?:boolean,
    twoFactorEnabled?:boolean,
    changeCredentials?:Date,
    createdAt:Date,
    updatedAt:Date
}



const userSchema=new mongoose.Schema<IUser>({
    fName:{type:String,required:true,minlength:3,maxlength:30,trim:true},
    lName:{type:String,required:true,minlength:3,maxlength:15,trim:true},
    email:{type:String,required:true,unique:true,trim:true,lowercase:true,index:true},
    password:{type:String,required: function(){
        return this.provider===userProvider.system?true:false
    }},
    age:{type:Number,min:18,max:80,required: function(){
        return this.provider===userProvider.system?true:false
    }},
    phone:{type:String},
    otp:{type:String},
    twoFactorEnabled:{type:Boolean},
    image:{type:String},
    deletedAt:{type:Date},
    blockedFriends:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
    restoredAT:{type:Date},
    deletedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
    restoredBy:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
    confirmed:{type:Boolean},
    friends:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
    provider:{type:String,enum:userProvider,default:userProvider.system},
    address:{type:String,trim:true},
    profileImage:{type:String},
    tempProfileImage:{type:String},
    isFrozen:{type:Boolean,default:false},
    changeCredentials:{type:Date},
    gender:{type:String,enum:GenderType,required: function(){
        return this.provider===userProvider.system?true:false
    }},
    role:{type:String,enum:RoleType,default:RoleType.user}
},{
    timestamps:true,
    toObject:{virtuals:true},
    toJSON:{virtuals:true}
})


userSchema.virtual("userName").set(function(value){
    const [fName,lName]=value.split(" ")
    this.set({fName,lName})
}).get(function(){
    return this.fName+" "+this.lName
})



export const userModel=mongoose.models.User||mongoose.model<IUser>("User",userSchema)