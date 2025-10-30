import { NextFunction, Request, Response } from "express";
import { decodedTokenAndFetchUser, GetSignature, TokenType } from "../utils/genrateToken";
import { AppError } from "../utils/classError";
import { GraphQLError } from "graphql";




export const authentication =  (tokenType:TokenType=TokenType.accessToken) => {
    return async (req:Request, res: Response, next: NextFunction) => {

      const { authorization } = req.headers;
      const [prefix, token] = authorization?.split(" ") || [];

      if (!prefix || !token) {
        throw new AppError("Wrong Token",403);
      }
  const signature = await GetSignature(prefix,tokenType)
      if(!signature){
        throw new AppError("Invalid Token",403);
}
const decoded=await decodedTokenAndFetchUser(token,signature)
if(!decoded){
    throw new AppError("Invalid Token",403);
}
req.user=decoded?.user
req.decoded=decoded?.decoded
      return next();
    } 
}


export const authenticationGraphQL =  async (authorization:string,tokenType:TokenType=TokenType.accessToken,) => {
      const [prefix, token] = authorization?.split(" ") || [];

      if (!prefix || !token) {
        throw new GraphQLError("Wrong Token",{extensions:{status:403}});
      }
  const signature = await GetSignature(prefix,tokenType)
      if(!signature){
        throw new GraphQLError("Invalid Token",{extensions:{status:403}});
}
const {user,decoded}=await decodedTokenAndFetchUser(token,signature)
return {user,decoded}
    } 

    
