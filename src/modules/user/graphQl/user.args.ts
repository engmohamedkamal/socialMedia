import { GraphQLEnumType, GraphQLID, GraphQLNonNull, GraphQLString } from "graphql";
import { GenderType } from "../../../DB/model/user.model";


export const getUserArgs={
        id:{type:new GraphQLNonNull(GraphQLID)}
}

export const createUserArgs={
        id:{type:GraphQLID},
        name:{type:GraphQLString},
        email:{type:GraphQLString},
        password:{type:GraphQLString},
        gender:{type:new GraphQLNonNull(new GraphQLEnumType({
            name:"Gender",
            values:{
                male:{value:GenderType.male},
                female:{value:GenderType.female}
            }
        })
)}
}