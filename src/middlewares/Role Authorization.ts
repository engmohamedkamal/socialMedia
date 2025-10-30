import { NextFunction, Request, Response } from "express";

import { AppError } from "../utils/classError"
import { RoleType } from "../DB/model/user.model";
import { GraphQLError } from "graphql";


export const authorization = ({accessRoles=[]}:{accessRoles:RoleType[]}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req?.user?.role;

    if (!userRole || !accessRoles.includes(userRole)) {
      throw new AppError("Forbidden: You don't have enough permission to access this resource", 403);
    }
    return next();
  };
};

export const authorizationGQL =async({accessRoles=[],role}:{accessRoles:RoleType[],role:RoleType}) => {
    if (!accessRoles.includes(role)) {
      throw new GraphQLError("Forbidden: You don't have enough permission to access this resource", {extensions:{statusCode:401}});
    }
    return true
  };