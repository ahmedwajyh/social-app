import type { HydratedDocument } from "mongoose";
import type { JwtPayload } from "jsonwebtoken";
import type { Iuser } from "../../DB/models/user.model.js";

declare module "express-serve-static-core" {
    interface Request {
        user?: HydratedDocument<Iuser>;
        payload?: JwtPayload & {
            id: string;
            email: string;
        };
    }
}

export {};