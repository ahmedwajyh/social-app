import type { NextFunction, Request, Response, RequestHandler } from "express";


export const successresponse=(fn:Function) =>{
    return async(req:Request,res:Response,next:NextFunction)=>{

const{status=200,message="done",data=undefined}=await fn(req,res,next)
return res.status(status).json({message,status,data})


    }
}