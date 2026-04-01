import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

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

@Injectable()
export class CommentsService implements OnModuleInit {

  // Saves next to your compiled dist / project root
  private readonly filePath = path.join(process.cwd(), 'comments-data.json');

  // Flat list — top-level comments AND replies stored together
  private flatStore: (Comment | Reply)[] = [];

  // ── Load from disk on server start ────────────────────────────────────
  onModuleInit() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        this.flatStore = JSON.parse(raw);
        console.log(`📂 Loaded ${this.flatStore.length} records from comments-data.json`);
      } else {
        // First run — seed with a welcome comment
        const welcome: Comment = {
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
    } catch (e) {
      console.error('❌ Failed to load comments from disk:', e);
      this.flatStore = [];
    }
  }

  // ── Write flat store to JSON file ─────────────────────────────────────
  private saveToDisk() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.flatStore, null, 2));
    } catch (e) {
      console.error('❌ Failed to save comments to disk:', e);
    }
  }

  // ── Build nested tree (comments with their replies) ───────────────────
  buildTree(): Comment[] {
    const topLevel = this.flatStore.filter(c => c.parentId === null) as Comment[];
    const replies   = this.flatStore.filter(c => c.parentId !== null) as Reply[];

    // Clone each top-level comment with an empty replies array
    const map = new Map<string, Comment>();
    topLevel.forEach(c => map.set(c.id, { ...c, replies: [] }));

    // Place each reply under its parent
    replies.forEach(reply => {
      const parent = map.get(reply.parentId);
      if (parent) parent.replies.push(reply);
    });

    // Newest comment first; replies stay in insertion order
    return Array.from(map.values()).reverse();
  }

  // ── Public API ────────────────────────────────────────────────────────

  getAll(): Comment[] {
    return this.buildTree();
  }

  add(username: string, text: string): Comment {
    const comment: Comment = {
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

  addReply(parentId: string, username: string, text: string): Reply | null {
    const parentExists = this.flatStore.find(c => c.id === parentId);
    if (!parentExists) {
      console.warn(`⚠️  Parent comment ${parentId} not found`);
      return null;
    }

    const reply: Reply = {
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
}