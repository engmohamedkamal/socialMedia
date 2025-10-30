import { GraphQLObjectType, GraphQLSchema } from 'graphql'

import UserFields from "../user/graphQl/user.fields"
import postFields from '../post/graphql/post.fields'




export const schemaGQL= new GraphQLSchema({
    query: new  GraphQLObjectType({
        name:"query",
        fields:{
            ...UserFields.query(),
            ...postFields.query()
        }
    }),
    mutation:new GraphQLObjectType({
        name:"mutation",
        fields:{
            ...UserFields.mutation
        }
    })
})