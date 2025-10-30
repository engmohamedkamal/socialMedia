import { GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql"
import { GenderType } from "../../../DB/model/user.model"
import { postType } from "./post.type";
import postService from "../post.service";





class postFields{
    constructor(){}

    query=()=>{
        return {
            getPosts:{
                type:new GraphQLList(postType),
                resolve:postService.getPostGQL
            }
        }
    };
    // mutation=()=>{
    //     return {  createUser:{
    //         type:postType,
    //         args:postArgs,
    //         resolve:PostService.createUser
    //     }}
    // }
}


export default new postFields()