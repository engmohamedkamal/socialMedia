import { GraphQLEnumType, GraphQLID, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GenderType, IUser } from "../../../DB/model/user.model";
import { HydratedDocument } from "mongoose";



export const userType=new GraphQLObjectType({
    name:"user",
    fields:{
        id:{type:GraphQLID},
        fName:{type:GraphQLString},
        lName:{type:GraphQLString},
        userName:{type:GraphQLString,resolve:((parent:HydratedDocument<IUser>)=>{
            return parent.gender===GenderType.male?"Mr: "+parent.userName:"Mrs: "+parent.userName
        })},
        email:{type:GraphQLString},
        password:{type:GraphQLString},
        gender:{type:new GraphQLNonNull(new GraphQLEnumType({
            name:"EnumGender",
            values:{
                male:{value:GenderType.male},
                female:{value:GenderType.female}
            }
        }))}
    }
})
