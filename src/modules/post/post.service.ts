import mongoose from "mongoose";

import { postModel } from "../../DB/models/post.model.js";
import { commentModel } from "../../DB/models/comment.model.js";

import {
    BadRequestException,
    ForbiddenException,
    NotFoundException
} from "../../common/exception/index.js";


class PostService {

    // Create Post
    createPost = async (
        userId: string,
        body: {
            content?: string | undefined;
            images?: string[] | undefined;
        }
    ) => {

        const content = body.content?.trim() ?? "";
        const images = body.images ?? [];

        if (!content && images.length === 0) {
            throw new BadRequestException(
                "A post must contain text or at least one image"
            );
        }

        const post = await postModel.create({
            author: new mongoose.Types.ObjectId(userId),
            content,
            images,
            likes: []
        });

        return this.getPost(userId, post._id.toString());
    };


    // Get All My Posts
    getFeed = async (
        userId: string,
        page = 1,
        limit = 20
    ) => {

        const [posts, total] = await Promise.all([

            postModel.find({ author: userId })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate(
                    "author",
                    "fName lName profilePicture isPrivate"
                ),

            postModel.countDocuments({
                author: userId
            })

        ]);

        return {
            posts,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    };


    // Get Single Post
    getPost = async (
        viewerId: string,
        postId: string
    ) => {

        const post = await postModel.findById(postId)
            .populate(
                "author",
                "fName lName profilePicture isPrivate followers"
            );

        if (!post) {
            throw new NotFoundException("Post not found");
        }

        const author = post.author as unknown as {
            _id: mongoose.Types.ObjectId;
            fName: string;
            lName: string;
            profilePicture?: string;
            isPrivate?: boolean;
            followers?: mongoose.Types.ObjectId[];
        };

        if (!author?._id) {
            throw new NotFoundException("Post author not found");
        }

        const isOwner =
            author._id.toString() === viewerId;

        const isFollower =
            author.followers?.some(
                (id) => id.toString() === viewerId
            ) ?? false;

        if (author.isPrivate && !isOwner && !isFollower) {
            throw new ForbiddenException(
                "This post belongs to a private account"
            );
        }

        const result = post.toObject();

        return {
            ...result,
            author: {
                _id: author._id,
                fName: author.fName,
                lName: author.lName,
                profilePicture: author.profilePicture
            }
        };
    };


    // Update Post
    updatePost = async (
        userId: string,
        postId: string,
        body: {
            content?: string | undefined;
            images?: string[] | undefined;
        }
    ) => {

        const post = await postModel.findById(postId);

        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.author.toString() !== userId) {
            throw new ForbiddenException(
                "You can only update your own posts"
            );
        }

        if (body.content !== undefined) {
            post.content = body.content.trim();
        }

        if (body.images !== undefined) {
            post.images = body.images;
        }

        if (!post.content?.trim() && post.images.length === 0) {
            throw new BadRequestException(
                "A post must contain text or at least one image"
            );
        }

        await post.save();

        return this.getPost(userId, postId);
    };


    // Delete Post
    deletePost = async (
        userId: string,
        postId: string
    ) => {

        const post = await postModel.findById(postId);

        if (!post) {
            throw new NotFoundException("Post not found");
        }

        if (post.author.toString() !== userId) {
            throw new ForbiddenException(
                "You can only delete your own posts"
            );
        }

        // Delete all comments belonging to this post
        await commentModel.deleteMany({
            post: post._id
        });

        // Delete the post
        await postModel.deleteOne({
            _id: postId
        });

        return {
            message: "Post and its comments deleted successfully"
        };
    };

}

export default new PostService();