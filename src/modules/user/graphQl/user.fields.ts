import { GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql"
import { GenderType } from "../../../DB/model/user.model"
import UserService from "../user.service"
import { createUserArgs, getUserArgs } from "./user.args"


const userType=new GraphQLObjectType({
    name:"user",
    fields:{
        id:{type:GraphQLID},
        name:{type:GraphQLString},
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

class UserFields{
    constructor(){}

    query=()=>{
        return {
            getOneUser:{
                type:userType,
                // args:getUserArgs,
                resolve:UserService.getOneUser
            },
            getUsers:{
                type:new GraphQLList(userType),
                resolve:UserService.getAllUsers
            }
        }
    };
    mutation=()=>{
        return {  createUser:{
            type:userType,
            args:createUserArgs,
            resolve:UserService.createUser
        }}
    }
}


export default new UserFields()