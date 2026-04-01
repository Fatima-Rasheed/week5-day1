"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentsService = void 0;
const common_1 = require("@nestjs/common");
const fs = require("fs");
const path = require("path");
let CommentsService = class CommentsService {
    constructor() {
        this.filePath = path.join(process.cwd(), 'comments-data.json');
        this.flatStore = [];
    }
    onModuleInit() {
        try {
            if (fs.existsSync(this.filePath)) {
                const raw = fs.readFileSync(this.filePath, 'utf-8');
                this.flatStore = JSON.parse(raw);
                console.log(`📂 Loaded ${this.flatStore.length} records from comments-data.json`);
            }
            else {
                const welcome = {
                    id: '1',
                    username: 'Alice',
                    text: 'Welcome to the real-time comment system! 🎉',
                    timestamp: new Date().toISOString(),
                    avatar: 'A',
                    parentId: null,
                    replies: [],
                };
                this.flatStore = [welcome];
                this.saveToDisk();
                console.log('📝 Created fresh comments-data.json');
            }
        }
        catch (e) {
            console.error('❌ Failed to load comments from disk:', e);
            this.flatStore = [];
        }
    }
    saveToDisk() {
        try {
            fs.writeFileSync(this.filePath, JSON.stringify(this.flatStore, null, 2));
        }
        catch (e) {
            console.error('❌ Failed to save comments to disk:', e);
        }
    }
    buildTree() {
        const topLevel = this.flatStore.filter(c => c.parentId === null);
        const replies = this.flatStore.filter(c => c.parentId !== null);
        const map = new Map();
        topLevel.forEach(c => map.set(c.id, { ...c, replies: [] }));
        replies.forEach(reply => {
            const parent = map.get(reply.parentId);
            if (parent)
                parent.replies.push(reply);
        });
        return Array.from(map.values()).reverse();
    }
    getAll() {
        return this.buildTree();
    }
    add(username, text) {
        const comment = {
            id: Date.now().toString(),
            username,
            text,
            timestamp: new Date().toISOString(),
            avatar: username.charAt(0).toUpperCase(),
            parentId: null,
            replies: [],
        };
        this.flatStore.push(comment);
        this.saveToDisk();
        return comment;
    }
    addReply(parentId, username, text) {
        const parentExists = this.flatStore.find(c => c.id === parentId);
        if (!parentExists) {
            console.warn(`⚠️  Parent comment ${parentId} not found`);
            return null;
        }
        const reply = {
            id: Date.now().toString() + '_r',
            username,
            text,
            timestamp: new Date().toISOString(),
            avatar: username.charAt(0).toUpperCase(),
            parentId,
        };
        this.flatStore.push(reply);
        this.saveToDisk();
        return reply;
    }
};
exports.CommentsService = CommentsService;
exports.CommentsService = CommentsService = __decorate([
    (0, common_1.Injectable)()
], CommentsService);
//# sourceMappingURL=comments.service.js.map