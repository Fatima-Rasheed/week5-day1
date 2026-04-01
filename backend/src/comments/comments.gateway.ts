import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { CommentsService } from './comments.service';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  },
})
export class CommentsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  // socketId → username
  private connectedUsers = new Map<string, string>();

  constructor(private readonly commentsService: CommentsService) {}

  // ─── Lifecycle ────────────────────────────────────────────────────────

  handleConnection(client: Socket) {
    console.log(`✅ Client connected: ${client.id}`);

    // Send the FULL nested tree (loaded from disk) to this client only
    const tree = this.commentsService.getAll();
    client.emit('load_comments', tree);

    this.broadcastOnlineCount();
  }

  handleDisconnect(client: Socket) {
    const username = this.connectedUsers.get(client.id);
    this.connectedUsers.delete(client.id);
    console.log(`❌ Disconnected: ${client.id} (${username ?? 'unknown'})`);
    this.broadcastOnlineCount();
  }

  // ─── Socket Events ────────────────────────────────────────────────────

  /**
   * Client registers their username on connect.
   * Payload: { username: string }
   */
  @SubscribeMessage('set_username')
  handleSetUsername(
    @MessageBody() data: { username: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.connectedUsers.set(client.id, data.username);
    this.broadcastOnlineCount();
  }

  /**
   * New top-level comment.
   * Payload: { username: string; text: string }
   */
  @SubscribeMessage('add_comment')
  handleAddComment(
    @MessageBody() data: { username: string; text: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data.text?.trim() || !data.username?.trim()) return;

    const comment = this.commentsService.add(
      data.username.trim(),
      data.text.trim(),
    );

    // Broadcast to ALL clients — frontend prepends it
    this.server.emit('new_comment', comment);

    // Notify everyone except the sender
    client.broadcast.emit('comment_notification', {
      username: data.username,
      text: data.text.trim(),
    });

    console.log(`💬 Comment by ${data.username}: ${data.text}`);
  }

  /**
   * Reply to an existing comment.
   * Payload: { parentId: string; username: string; text: string }
   */
  @SubscribeMessage('add_reply')
  handleAddReply(
    @MessageBody() data: { parentId: string; username: string; text: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data.text?.trim() || !data.username?.trim() || !data.parentId) return;

    const reply = this.commentsService.addReply(
      data.parentId,
      data.username.trim(),
      data.text.trim(),
    );

    if (!reply) return;

    // Broadcast reply to ALL clients
    // Frontend will find the matching comment by reply.parentId and append it
    this.server.emit('new_reply', reply);

    // Notify others
    client.broadcast.emit('comment_notification', {
      username: data.username,
      text: `↩ replied: ${data.text.trim()}`,
    });

    console.log(`↩ Reply by ${data.username} on ${data.parentId}: ${data.text}`);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private broadcastOnlineCount() {
    this.server.emit('online_count', this.server.sockets.sockets.size);
  }
}