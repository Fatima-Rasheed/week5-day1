import { OnModuleInit } from '@nestjs/common';
export interface Reply {
    id: string;
    username: string;
    text: string;
    timestamp: string;
    avatar: string;
    parentId: string;
}
export interface Comment {
    id: string;
    username: string;
    text: string;
    timestamp: string;
    avatar: string;
    parentId: null;
    replies: Reply[];
}
export declare class CommentsService implements OnModuleInit {
    private readonly filePath;
    private flatStore;
    onModuleInit(): void;
    private saveToDisk;
    buildTree(): Comment[];
    getAll(): Comment[];
    add(username: string, text: string): Comment;
    addReply(parentId: string, username: string, text: string): Reply | null;
}
